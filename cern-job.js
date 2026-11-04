#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import * as cheerio from 'cheerio';

const DEFAULT_OUTPUT = 'Job description.md';
const FETCH_TIMEOUT_MS = 30_000;

const USAGE = `Usage: cern-job <url> [options]

Create a Markdown file from a CERN job offer page.

Arguments:
  url                  Job offer URL, e.g. https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/

Options:
  -o, --output <file>  Output file (default: "${DEFAULT_OUTPUT}")
  -f, --force          Overwrite the output file if it exists
  -h, --help           Show this help`;

class UsageError extends Error {}

function normalizeSpace(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function inlineMarkdown($, nodes) {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += node.data;
    } else if (node.type === 'tag') {
      const inner = inlineMarkdown($, $(node).contents().toArray());
      const trimmed = inner.trim();
      if (node.name === 'br') {
        out += ' ';
      } else if (!trimmed) {
        out += inner;
      } else if (node.name === 'strong' || node.name === 'b') {
        out += inner.replace(trimmed, () => `**${trimmed}**`);
      } else if (node.name === 'em' || node.name === 'i') {
        out += inner.replace(trimmed, () => `*${trimmed}*`);
      } else if (node.name === 'a' && $(node).attr('href')) {
        out += inner.replace(trimmed, () => `[${trimmed}](${$(node).attr('href')})`);
      } else {
        out += inner;
      }
    }
  }
  return out;
}

function listItems($, list) {
  return $(list)
    .children('li')
    .toArray()
    .map((li) => normalizeSpace(inlineMarkdown($, $(li).contents().toArray())))
    .filter(Boolean);
}

function bulletList(items) {
  return items.map((item) => `- ${item}`).join('\n');
}

// Free-form rich text: paragraphs and lists, possibly mixed with loose inline nodes.
function richTextBlocks($, containers) {
  const blocks = [];
  for (const container of containers) {
    let inline = [];
    const flushInline = () => {
      const text = normalizeSpace(inlineMarkdown($, inline));
      if (text) blocks.push(text);
      inline = [];
    };
    for (const node of $(container).contents().toArray()) {
      if (node.type === 'tag' && (node.name === 'ul' || node.name === 'ol')) {
        flushInline();
        const items = listItems($, node);
        if (items.length) blocks.push(bulletList(items));
      } else if (node.type === 'tag' && node.name === 'p') {
        flushInline();
        const text = normalizeSpace(inlineMarkdown($, $(node).contents().toArray()));
        if (text) blocks.push(text);
      } else {
        inline.push(node);
      }
    }
    flushInline();
  }
  return blocks;
}

function conditionItems($) {
  const headline = $('.job-offer__conditions-top .item')
    .toArray()
    .map((item) => {
      const label = normalizeSpace($(item).find('strong').first().text());
      const value = normalizeSpace($(item).find('span').first().text());
      return value ? `${label} ${value}` : label;
    })
    .filter(Boolean);
  const table = $('.job-offer__conditions-table-item')
    .toArray()
    .flatMap((block) => {
      const items = $(block).find('ul').toArray().flatMap((list) => listItems($, list));
      const notice = normalizeSpace($(block).find('.notice').text());
      // Other blocks (e.g. "Medical hazard") need their heading: items alone lose their meaning.
      const prefix = $(block).hasClass('employment-conditions')
        ? ''
        : `${normalizeSpace($(block).find('h3').first().text())}: `;
      return [...items.map((item) => `${prefix}${item}`), ...(notice ? [notice] : [])];
    });
  return [...headline, ...table];
}

function summaryItems($) {
  const header = $('.job-offer__header-infos');
  const fields = [
    ['Reference', normalizeSpace(header.find('.ref').text())],
    ['Location', normalizeSpace(header.find('.location').text())],
    ['Application deadline', normalizeSpace(header.find('.before').text()).replace(/^Before\s+/, '')],
    ['Apply', header.find('a.apply').attr('href')],
  ];
  return fields.flatMap(([label, value]) => {
    if (value) return [`${label}: ${value}`];
    console.error(`Warning: field "${label}" not found on the page.`);
    return [];
  });
}

function jobToMarkdown(html) {
  const $ = cheerio.load(html);

  const title = normalizeSpace($('h1.job-offer__title').text());
  if (!title) {
    throw new Error('This page is not a CERN job offer (no job title found).');
  }

  const sections = [
    ["What you'll do", richTextBlocks($, $('.job-offer__missions .content').toArray()).join('\n\n'), true],
    ['Your responsibilities', bulletList(listItems($, $('.job-offer__responsibilities ul').first())), false],
    ['Your profile', bulletList(listItems($, $('.job-offer__profile-list ul').first())), false],
    ['Your skills', bulletList(listItems($, $('.job-offer__skills ul').first())), false],
    ['Conditions', bulletList(conditionItems($)), false],
  ];

  const parts = [`# ${title}`];
  const summary = summaryItems($);
  if (summary.length) parts.push(bulletList(summary));
  for (const [heading, body, spaced] of sections) {
    if (!body) {
      console.error(`Warning: section "${heading}" not found on the page.`);
      continue;
    }
    parts.push(`## ${heading}${spaced ? '\n' : ''}\n${body}`);
  }
  return `${parts.join('\n\n')}\n`;
}

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'cern-job-cli' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Could not fetch ${url}: HTTP ${response.status}`);
  }
  return response.text();
}

function parseCommandLine() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o', default: DEFAULT_OUTPUT },
        force: { type: 'boolean', short: 'f', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const { values, positionals } = parsed;
  if (values.help) return { help: true };
  if (positionals.length !== 1) {
    throw new UsageError('Expected exactly one job offer URL.');
  }
  if (!URL.canParse(positionals[0]) || !/^https?:$/.test(new URL(positionals[0]).protocol)) {
    throw new UsageError(`Invalid URL: ${positionals[0]}`);
  }
  return { url: positionals[0], output: values.output, force: values.force };
}

async function main() {
  const options = parseCommandLine();
  if (options.help) {
    console.log(USAGE);
    return;
  }
  const markdown = jobToMarkdown(await fetchPage(options.url));
  try {
    await writeFile(options.output, markdown, { encoding: 'utf8', flag: options.force ? 'w' : 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error(`"${options.output}" already exists. Use --force to overwrite it or --output to choose another file.`);
    }
    throw error;
  }
  console.log(`Created ${options.output}`);
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  if (error instanceof UsageError) console.error(`\n${USAGE}`);
  process.exitCode = error instanceof UsageError ? 2 : 1;
});
