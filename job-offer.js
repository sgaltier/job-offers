#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import * as cheerio from 'cheerio';
import { renderOffer } from './lib/markdown.js';
import { SITES, findSite } from './sites/index.js';

const DEFAULT_OUTPUT = 'Job description.md';
const FETCH_TIMEOUT_MS = 30_000;

const KNOWN_URLS = SITES.map((site) => `  ${site.name}: ${site.urlFormat}`).join('\n');
const COOKIE_VARIABLES = SITES.filter((site) => site.cookieEnv)
  .map((site) => `  ${site.cookieEnv.padEnd(19)}  Session cookie sent to ${site.name}, whose offers require signing in`)
  .join('\n');

const USAGE = `Usage: job-offer <url> [options]

Create a Markdown file from a job offer page of a known site.

Arguments:
  url                  Job offer URL, in one of the known formats below

Options:
  -o, --output <file>  Output file (default: "${DEFAULT_OUTPUT}")
  -f, --force          Overwrite the output file if it exists
  --html <file>        Read the page from a file saved from the browser instead
                       of downloading it
  -h, --help           Show this help

Environment variables:
${COOKIE_VARIABLES}

Known job offers:
${KNOWN_URLS}`;

class UsageError extends Error {}
class UnsupportedOfferError extends Error {}

async function fetchPage(url, site) {
  const headers = { 'User-Agent': 'job-offer-cli' };
  const cookie = site.cookieEnv && process.env[site.cookieEnv];
  if (cookie) headers.Cookie = cookie;
  const target = site.downloadUrl?.(url) ?? url;
  const response = await fetch(target, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Could not fetch ${target}: HTTP ${response.status}`);
  }
  // Without a valid session, such sites redirect to their sign-in page.
  if (site.cookieEnv && response.redirected && findSite(response.url) !== site) {
    throw new Error(
      `${site.name} redirected ${url} to ${response.url}: its offers require signing in. ` +
        `Set ${site.cookieEnv} to a valid session cookie, or save the page from your browser and use --html.`,
    );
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
        html: { type: 'string' },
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
  return { url: positionals[0], output: values.output, force: values.force, html: values.html };
}

async function main() {
  const options = parseCommandLine();
  if (options.help) {
    console.log(USAGE);
    return;
  }
  const site = findSite(options.url);
  if (!site) {
    throw new UnsupportedOfferError(
      `Unsupported job offer URL: ${options.url}\nThis tool does not know how to process this type of offer. Known job offers:\n${KNOWN_URLS}`,
    );
  }
  const page = options.html ? await readFile(options.html, 'utf8') : await fetchPage(options.url, site);
  const markdown = renderOffer(site, site.extract(cheerio.load(page), options.url));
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
  if (error instanceof UsageError) {
    console.error(`\n${USAGE}`);
    process.exitCode = 2;
  } else {
    process.exitCode = error instanceof UnsupportedOfferError ? 3 : 1;
  }
});
