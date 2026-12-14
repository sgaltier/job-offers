import { bulletList, inlineMarkdown, normalizeSpace } from '../lib/markdown.js';

const ORIGIN = 'https://wipo.taleo.net';
const ORGANIZATION = 'World Intellectual Property Organization (WIPO)';
const TIME_ZONE = 'Europe/Zurich';
const PROFILE = 'Your profile';
const OBSERVATIONS = 'Observations';
const SMALL_WORDS = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'or', 'the', 'to']);

// Parts of the page that make up "Your profile", as subheadings. A subheading about competencies
// in them is placed beside them rather than under them.
const PROFILE_PARTS = ['Requirements', 'Organizational Competencies'];

// Keys of the offer data in the page. The G… keys are fields of WIPO's own career section.
const UNIT = 'G170205120713';
const GRADE = 'G20105120713';
const DURATION = 'G170105120713';

// Marks the line breaks of a paragraph: it is not white space, so normalizeSpace keeps it.
const LINE_BREAK = '';

function straightQuotes(text) {
  return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
}

function capitalizeWords(text) {
  return text
    .split(' ')
    .map((word, index) => (index > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function sentenceCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function quotedStrings(text) {
  return [...text.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(([, value]) => value.replace(/\\(.)/g, '$1'));
}

// The page is filled by a script: the values of the offer, in the order of their keys.
function offerData($) {
  const script = $('script').text();
  const keys = quotedStrings(script.match(/descRequisition: \{[^}]*?_hlid: \[([^\]]*)\]/)?.[1] ?? '');
  const values = quotedStrings(script.match(/fillList\('requisitionDescriptionInterface', 'descRequisition', \[(.*)\]\)/)?.[1] ?? '');
  const data = new Map();
  keys.forEach((key, index) => {
    const name = key.replace(/^reqlistitem\./, '');
    if (!data.has(name)) data.set(name, values[index]);
  });
  return data;
}

// Text of the nodes, one entry per line. Bold, italics and underlining only lay out the page and
// are dropped; links are kept.
function textLines($, nodes) {
  const copy = $('<div></div>').append($(nodes).clone());
  copy.find('strong, b, em, i, u').each((_, element) => {
    $(element).replaceWith($(element).contents());
  });
  copy.find('br').replaceWith(LINE_BREAK);
  return inlineMarkdown($, copy.contents().toArray())
    .split(LINE_BREAK)
    .map((line) => straightQuotes(normalizeSpace(line)))
    .filter(Boolean);
}

function plainText($, element) {
  return straightQuotes(normalizeSpace($(element).text()));
}

function textOutsideBold($, element) {
  return normalizeSpace($(element).clone().find('strong, b').remove().end().text());
}

// The bold text at the start of the paragraph, such as "Mobility:".
function boldLabel($, paragraph) {
  let label = '';
  // Returns false once it reaches text that is not in bold.
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.type === 'text') {
        if (node.data.trim()) return false;
      } else if (node.type === 'tag' && (node.name === 'strong' || node.name === 'b')) {
        label += $(node).text();
      } else if (node.type === 'tag' && !walk($(node).contents().toArray())) {
        return false;
      }
    }
    return true;
  };
  walk($(paragraph).contents().toArray());
  return normalizeSpace(label);
}

// Every item but the last ends with a semicolon, unless it ends with a colon, and the last one
// with a full stop. A short label before a colon is set in bold.
function listBlock(items) {
  const last = items.length - 1;
  return bulletList(
    items.map((item, index) => {
      const text =
        index < last
          ? /[:;]$/.test(item)
            ? item
            : item.replace(/[.,]?$/, ';')
          : /[.!?:]$/.test(item)
            ? item
            : `${item.replace(/[;,]$/, '')}.`;
      return text.replace(/^([^:.;]+):\s/, (label, name) => (name.split(' ').length <= 6 ? `**${name}:** ` : label));
    }),
  );
}

// A vertical table of "label, value" rows, the first holding the grade alone and the last one such
// as "Currency USD", becomes a table of one row.
function salaryTable($, table) {
  const pairs = $(table)
    .find('tr')
    .toArray()
    .map((row) =>
      $(row)
        .children('td, th')
        .toArray()
        .map((cell) => plainText($, cell))
        .filter(Boolean),
    )
    .filter((cells) => cells.length)
    .map((cells, index) => {
      if (cells.length > 1) return [sentenceCase(cells[0]), cells[1]];
      if (index === 0) return ['Grade', cells[0]];
      const [, label, value] = cells[0].match(/^(.+)\s(\S+)$/) ?? [];
      return label ? [sentenceCase(label), value] : null;
    })
    .filter(Boolean);
  return {
    values: new Map(pairs),
    block: [
      `| ${pairs.map(([label]) => label).join(' | ')} |`,
      `|${pairs.map(() => '---').join('|')}|`,
      `| ${pairs.map(([, value]) => value).join(' | ')} |`,
    ].join('\n'),
  };
}

// The paragraphs and tables of the description, divs being only wrappers.
function descriptionBlocks($, container) {
  return $(container)
    .children()
    .toArray()
    .flatMap((element) => (element.name === 'div' && !$(element).is(':has(table)') ? descriptionBlocks($, element) : [element]))
    .flatMap((element) => (element.name === 'div' ? $(element).find('table').first().toArray() : [element]))
    .filter((element) => element.name === 'table' || plainText($, element));
}

// "1. Organizational Context" opens a part of the page, "a. Organizational Setting" or "Mobility:"
// a subheading: their text is in bold, except for the letter before it.
function headingOf($, paragraph) {
  const text = plainText($, paragraph);
  if (paragraph.name !== 'p' || !/^([a-z]\.)?$/.test(textOutsideBold($, paragraph))) return null;
  const name = capitalizeWords(text.replace(/^(\d+|[a-z])\.\s*/, '').replace(/\s*:$/, ''));
  return { name, part: /^\d+\./.test(text) };
}

// The parts of the page in order, each with its elements. The paragraphs before the first part
// come under '', and those after a line of underscores under OBSERVATIONS.
function pageParts($, blocks) {
  const parts = new Map([['', []]]);
  let current = '';
  for (const block of blocks) {
    const heading = headingOf($, block);
    if (heading?.part || /^_+$/.test(plainText($, block))) {
      current = heading?.part ? heading.name : OBSERVATIONS;
      parts.set(current, []);
    } else {
      parts.get(current).push(block);
    }
  }
  return parts;
}

// Free text of a part, with subheadings of the given level. Consecutive items such as "a. …" or
// "1. …" form a list; under "Your profile", so does every paragraph.
function contentBlocks($, elements, level, { profile = false } = {}) {
  const blocks = [];
  let items = [];
  let numbered = [];
  const flush = () => {
    if (items.length) blocks.push(listBlock(items));
    if (numbered.length) blocks.push(numbered.join('\n'));
    items = [];
    numbered = [];
  };
  const table = { values: new Map() };
  for (const element of elements) {
    if (element.name === 'table') {
      flush();
      Object.assign(table, salaryTable($, element));
      blocks.push(table.block);
      continue;
    }
    const heading = headingOf($, element);
    const label = boldLabel($, element);
    const lines = textLines($, $(element).contents().toArray());
    if (heading) {
      flush();
      const competencies = profile && /Competencies/.test(heading.name);
      blocks.push(`${'#'.repeat(competencies ? level - 1 : level)} ${heading.name}`);
    } else if (/^\d+\.\s/.test(lines[0])) {
      if (items.length) flush();
      numbered.push(lines[0]);
    } else if (/^[a-z]\.\s/.test(lines[0])) {
      if (numbered.length) flush();
      items.push(lines[0].replace(/^[a-z]\.\s*/, ''));
    } else if (label.endsWith(':') && label.split(' ').length <= 4) {
      flush();
      blocks.push(`${'#'.repeat(level)} ${capitalizeWords(label.replace(/\s*:$/, ''))}`);
      blocks.push(lines.join(' ').slice(label.length).trim());
    } else if (profile || lines.length > 1) {
      flush();
      blocks.push(listBlock(lines));
    } else {
      flush();
      blocks.push(lines[0].replace(/^([*+-])\s/, '\\$1 '));
    }
  }
  flush();
  return { blocks, salary: table.values };
}

// "Application Incubator Division" becomes "Application Incubator Division (AID)" if the text
// names it so.
function withAbbreviation(name, text) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const abbreviation = text.match(new RegExp(String.raw`${escaped} \(([A-Z]{2,})\)`))?.[1];
  return abbreviation ? `${name} (${abbreviation})` : name;
}

export default {
  id: 'wipo',
  name: 'WIPO',
  urlFormat: `${ORIGIN}/careersection/wp_2/jobdetail.ftl?job=<number>`,
  hosts: ['wipo.taleo.net'],
  path: /^\/careersection\/wp_2\/jobdetail\.ftl$/,
  params: { job: /^[\w-]+$/ },
  layout: {
    summaryTable: { heading: 'At a glance', columns: ['Item', 'Detail'] },
    separator: '---',
  },

  // Without a time zone, the site gives the deadline in a time zone that varies between requests.
  downloadUrl(url) {
    const download = new URL(url);
    download.searchParams.delete('tz');
    download.searchParams.set('tzname', TIME_ZONE);
    return download.href;
  },

  extract($, url) {
    const data = offerData($);
    const title = normalizeSpace(data.get('title') ?? '');
    // The description is encoded with JavaScript's escape().
    const description = $('<div></div>').html(unescape((data.get('description') ?? '').replace(/^!\*!/, '')));
    const parts = pageParts($, descriptionBlocks($, description));
    const descriptionText = plainText($, description);

    const intro = parts.get('');
    const notes = intro
      .filter((paragraph) => boldLabel($, paragraph))
      .map((paragraph) => {
        const label = boldLabel($, paragraph);
        const text = textLines($, $(paragraph).contents().toArray()).join(' ');
        return `> **${sentenceCase(label.replace(/\s*:$/, ''))}:** ${text.slice(label.length).replace(/^\s*:?\s*/, '')}`;
      });
    const typeOfPost = intro.map((paragraph) => plainText($, paragraph).match(/^This post is an? (.+)\.$/)?.[1]).find(Boolean);

    const sections = [];
    const profile = { heading: PROFILE, blocks: [] };
    let salary = new Map();
    for (const [heading, elements] of parts) {
      if (!heading) continue;
      if (PROFILE_PARTS.includes(heading)) {
        if (!sections.includes(profile)) sections.push(profile);
        profile.blocks.push(`### ${heading}`, ...contentBlocks($, elements, 4, { profile: true }).blocks);
      } else {
        const content = contentBlocks($, elements, 3);
        if (content.salary.size) salary = content.salary;
        sections.push({ heading, blocks: content.blocks });
      }
    }
    if (!sections.includes(profile)) sections.push(profile);

    const units = (data.get(UNIT) ?? '').split(',').map(normalizeSpace).filter(Boolean);
    const unit = (kind) => {
      const name = units.find((part) => part.endsWith(` ${kind}`));
      return name && withAbbreviation(name, descriptionText);
    };
    const [total, annual, adjustment] = ['Total salary', 'Annual salary', 'Post adjustment'].map((label) => salary.get(label));
    const job = new URL(url).searchParams.get('job');
    const deadline = normalizeSpace(data.get('unpostingdate') ?? '');

    return {
      title,
      intro: [
        `> **Source :** [wipo.taleo.net – WIPO Staff Recruitment${job ? `, vacancy ${job}` : ''}](${ORIGIN}${new URL(url).pathname}?job=${job})`,
      ],
      summary: [
        ['Organization', ORGANIZATION],
        ['Vacancy reference', normalizeSpace(data.get('contestnumber') ?? '')],
        ['Grade', normalizeSpace(data.get(GRADE) ?? '')],
        ['Type of post', typeOfPost && typeOfPost.charAt(0).toUpperCase() + typeOfPost.slice(1)],
        ['Contract duration', normalizeSpace(data.get(DURATION) ?? '')],
        ['Publication date', normalizeSpace(data.get('postingdate') ?? '')],
        ['Application deadline', deadline && `${deadline} (Geneva time)`],
        ['Total annual salary', total && annual && adjustment && `${total} (annual salary ${annual} + post adjustment ${adjustment})`],
        ['Division', unit('Division')],
        ['Department', unit('Department')],
        ['Sector', unit('Sector')],
        ['Reporting to', descriptionText.match(/works under the supervision of (?:the )?(.+?)\./)?.[1]],
        ['Duty station', normalizeSpace(data.get('primarylocation') ?? '')],
      ],
      notes,
      sections: [...sections, { heading: 'Duty Station', blocks: [normalizeSpace(data.get('primarylocation') ?? '')].filter(Boolean) }],
    };
  },
};
