import { bulletList, inlineMarkdown, listItems, normalizeSpace } from '../lib/markdown.js';

const ORIGIN = 'https://jobs.itu.int';
const ORGANIZATION = 'International Telecommunication Union (ITU)';
const HEADER = 'INTERNATIONAL TELECOMMUNICATION UNION';
const PROFILE = 'Your profile';
const BLOCK_TAGS = new Set(['p', 'div', 'ul', 'ol']);

// Headings of the page placed under "About ITU", and those that make up "Your profile", in the
// order of the file. Every other heading opens a section of its own, in the order of the page.
const ABOUT_PARTS = ['ORGANIZATIONAL UNIT', 'ORGANIZATIONAL CONTEXT', 'BACKGROUND INFORMATION'];
const PROFILE_PARTS = [
  'QUALIFICATIONS REQUIRED',
  'QUALIFICATION REQUIRED',
  'COMPETENCIES',
  'CORE COMPETENCIES',
  'FUNCTIONAL COMPETENCIES',
  'TECHNICAL COMPETENCIES',
];
const SMALL_WORDS = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'or', 'the', 'to']);

// A name in capitalized words, such as "Informatics, Administration and Publications Department".
const NAME = String.raw`[A-Z][\w'&-]*(?:,? (?:(?:and|of|for|the) )?[A-Z][\w'&-]*)*`;

function titleCase(heading) {
  return heading
    .toLowerCase()
    .split(' ')
    .map((word, index) => (index > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function isUpperCaseHeading(text) {
  return /[A-Z]/.test(text) && text === text.toUpperCase() && !/[.:]$/.test(text);
}

function countWords(text) {
  return text.replace(/\([^)]*\)/g, '').split(/\s+/).filter((word) => /\w/.test(word)).length;
}

// The plain text of the nodes, one entry per line, lines being separated by <br>.
function textLines($, nodes) {
  const copy = $('<div></div>').append($(nodes).clone());
  copy.find('br').replaceWith('\n');
  return copy.text().split('\n').map(normalizeSpace).filter(Boolean);
}

function removeRepeatedSentences(text) {
  return text.replace(/(^|[.!?] )([A-Z][^.!?]*[.!?])(?: \2)+(?= |$)/g, '$1$2');
}

// Every item but the last ends with a semicolon, unless it ends with a colon, and the last one
// with a full stop.
function listBlock(items) {
  const last = items.length - 1;
  return bulletList(
    items.map((item, index) => {
      if (index < last) return /[:;]$/.test(item) ? item : item.replace(/[.,]?$/, ';');
      return /[.!?:]$/.test(item) ? item : `${item.replace(/[;,]$/, '')}.`;
    }),
  );
}

// "Applying Expertise; Effective Communication; …, and; Teamwork and Collaboration." is a list.
function semicolonItems(text) {
  const items = text.split(/\s*;\s*/).filter(Boolean);
  if (items.length < 3 || items.some((item) => countWords(item) > 6)) return null;
  return items.map((item) => item.replace(/,?\s+and$/, ''));
}

function subheading(text, level) {
  return `${'#'.repeat(level)} ${text.replace(/\s*:$/, '')}`;
}

// A paragraph, or loose text. A label ending with a colon, entirely in bold or of a few words, is a
// subheading. A paragraph entirely in bold or italics is taken as plain text, and one split by
// line breaks is a list, whose lines may start with "•".
function paragraphBlocks($, nodes, level) {
  const lines = textLines($, nodes);
  if (lines.length > 1) {
    const blocks = [];
    let items = [];
    const flushItems = () => {
      if (items.length > 1) blocks.push(listBlock(items));
      else if (items.length) blocks.push(items[0]);
      items = [];
    };
    for (const line of lines) {
      if (line.endsWith(':') && countWords(line) <= 4) {
        flushItems();
        blocks.push(subheading(line, level));
      } else {
        items.push(line.replace(/^[•·]\s*/, ''));
      }
    }
    flushItems();
    return blocks;
  }
  if (!lines.length) return [];
  const text = lines[0];
  const emphasis = normalizeSpace($(nodes).find('strong, b, em, i').addBack('strong, b, em, i').first().text());
  if (text.endsWith(':') && (emphasis === text || countWords(text) <= 4)) return [subheading(text, level)];
  const items = semicolonItems(text);
  if (items) return [listBlock(items)];
  if (emphasis === text) return [removeRepeatedSentences(text)];
  return [removeRepeatedSentences(normalizeSpace(inlineMarkdown($, nodes)))];
}

// Free text of the page, with subheadings of the given level. Consecutive lines of text (div) form
// a list.
function contentBlocks($, nodes, level) {
  const blocks = [];
  let inline = [];
  let lines = [];
  const flushLines = () => {
    if (lines.length) blocks.push(listBlock(lines));
    lines = [];
  };
  const flushInline = () => {
    const paragraph = paragraphBlocks($, inline, level);
    if (paragraph.length) {
      flushLines();
      blocks.push(...paragraph);
    }
    inline = [];
  };
  const walk = (children) => {
    for (const node of children) {
      if (node.type !== 'tag' || !BLOCK_TAGS.has(node.name)) {
        inline.push(node);
        continue;
      }
      flushInline();
      const element = $(node);
      if (node.name === 'div' && element.children().toArray().some((child) => BLOCK_TAGS.has(child.name))) {
        flushLines();
        walk(element.contents().toArray());
      } else if (node.name === 'div') {
        const line = normalizeSpace(inlineMarkdown($, element.contents().toArray()));
        if (line) lines.push(line);
      } else {
        flushLines();
        if (node.name === 'p') {
          blocks.push(...paragraphBlocks($, element.contents().toArray(), level));
        } else {
          const items = listItems($, node);
          if (items.length) blocks.push(listBlock(items));
        }
      }
    }
  };
  walk(nodes);
  flushInline();
  flushLines();
  return blocks;
}

// The nodes of the description under each heading of the page: an upper-case paragraph, or an h2
// whose text follows in the next element. A heading repeated, possibly with "(continuation)",
// continues the same part.
function pageParts($, description) {
  const parts = new Map([[HEADER, []]]);
  let current = HEADER;
  const open = (heading) => {
    current = heading.replace(/\s*\(continuation\)$/i, '');
    if (!parts.has(current)) parts.set(current, []);
  };
  for (const node of description.contents().toArray()) {
    const element = $(node);
    if (node.type === 'tag' && element.find('h2').length) {
      for (const h2 of element.find('h2').toArray()) {
        open(normalizeSpace($(h2).text()));
        parts.get(current).push(...$(h2).parent().next().toArray());
      }
    } else if (node.type === 'tag' && node.name === 'p' && isUpperCaseHeading(normalizeSpace(element.text()))) {
      open(normalizeSpace(element.text()));
    } else {
      parts.get(current).push(node);
    }
  }
  return parts;
}

// "Label: value" lines of the paragraphs under the page title. A note in parentheses after the
// label, such as "Application deadline (Midnight Geneva Time)", moves after the value.
function readFields($, paragraphs) {
  const fields = new Map();
  for (const paragraph of paragraphs) {
    for (const line of textLines($, $(paragraph).contents().toArray())) {
      const [, label, note, value] = line.match(/^([^:(]+?)\s*(?:\(([^)]*)\)\s*)?:\s*(.*)$/) ?? [];
      if (!label || /^\[\[.*\]\]$/.test(value)) continue;
      fields.set(label, value && note ? `${value} (${note})` : value);
    }
  }
  return fields;
}

function isFieldParagraph($, node) {
  return (
    node.type === 'tag' &&
    node.name === 'p' &&
    $(node)
      .find('strong, b')
      .toArray()
      .some((label) => normalizeSpace($(label).text()).endsWith(':'))
  );
}

// "BR" becomes "BR (Radiocommunication Bureau)" if the text names it "… Radiocommunication Bureau (BR)".
function withFullName(abbreviation, text) {
  if (!abbreviation) return abbreviation;
  const escaped = abbreviation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const name = text.match(new RegExp(String.raw`\b(${NAME}) \(${escaped}\)`))?.[1].replace(/^The /, '');
  return name ? `${abbreviation} (${name})` : abbreviation;
}

function partText($, parts, heading) {
  return normalizeSpace($(parts.get(heading) ?? []).text());
}

export default {
  id: 'itu',
  name: 'ITU',
  urlFormat: `${ORIGIN}/job/<title>/<number>/`,
  hosts: ['jobs.itu.int'],
  path: /^\/job\/[^/]+\/\d+\/?$/,
  layout: {
    summaryTable: { heading: 'At a glance', columns: ['Item', 'Detail'] },
    separator: '---',
  },

  extract($, url) {
    const description = $('.jobDisplayShell .jobdescription').first();
    const title = description.length ? normalizeSpace($('meta[property="og:title"]').attr('content') ?? '') : '';
    // The links of the page template are broken: they are kept as text only.
    description.find('a').each((_, link) => {
      $(link).replaceWith($(link).contents());
    });

    const parts = pageParts($, description);
    const header = parts.get(HEADER);
    const fields = readFields($, header.filter((node) => isFieldParagraph($, node)));
    const about = header.filter((node) => !isFieldParagraph($, node) && normalizeSpace($(node).text()) !== title);
    const unitText = `${partText($, parts, 'ORGANIZATIONAL UNIT')} ${partText($, parts, 'ORGANIZATIONAL CONTEXT')}`;
    const division = partText($, parts, 'ORGANIZATIONAL CONTEXT').match(new RegExp(String.raw`\b(${NAME} Division \([A-Z]+\))`))?.[1];
    const salary = description
      .find('p')
      .toArray()
      .flatMap((paragraph) => textLines($, $(paragraph).contents().toArray()))
      .map((line) => line.match(/^Annual salary from (.+)$/i)?.[1])
      .find(Boolean);
    const number = fields.get('Vacancy notice no');

    const sections = [];
    const profile = { heading: PROFILE, blocks: [] };
    for (const [heading, nodes] of parts) {
      if (heading === HEADER || ABOUT_PARTS.includes(heading)) continue;
      if (PROFILE_PARTS.includes(heading)) {
        if (!sections.includes(profile)) sections.push(profile);
      } else {
        sections.push({ heading: titleCase(heading), blocks: contentBlocks($, nodes, 3) });
      }
    }
    if (!sections.includes(profile)) sections.push(profile);
    profile.blocks = PROFILE_PARTS.filter((heading) => parts.has(heading)).flatMap((heading) => [
      `### ${titleCase(heading)}`,
      ...contentBlocks($, parts.get(heading), 4),
    ]);
    const aboutBlocks = [
      ...contentBlocks($, about, 3),
      ...ABOUT_PARTS.filter((heading) => parts.has(heading)).flatMap((heading) => [
        `### ${titleCase(heading)}`,
        ...contentBlocks($, parts.get(heading), 4),
      ]),
    ];

    return {
      title,
      intro: [
        `> **Source :** [jobs.itu.int – ITU Careers${number ? `, vacancy notice no. ${number}` : ''}](${ORIGIN}${new URL(url).pathname})`,
      ],
      summary: [
        ['Organization', ORGANIZATION],
        ['Vacancy notice no.', number],
        ['Position number', fields.get('Position number')],
        ['Grade', fields.get('Grade')],
        ['Sector', withFullName(fields.get('Sector'), unitText)],
        ['Department', withFullName(fields.get('Department'), unitText)],
        ['Division', division],
        ['Type of contract', fields.get('Type of contract')],
        ['Duration of contract', fields.get('Duration of contract')],
        ['Recruitment open to', fields.get('Recruitment open to')],
        ['Application deadline', fields.get('Application deadline')],
        ['Annual salary', salary && `From ${salary}`],
        ['Country of contract', fields.get('Country of contract')],
        ['Duty station', fields.get('Duty station')],
      ],
      sections: [
        { heading: 'About ITU', blocks: aboutBlocks },
        ...sections,
        { heading: 'Duty Station', blocks: [normalizeSpace($('meta[itemprop="streetAddress"]').attr('content') ?? '')].filter(Boolean) },
      ],
    };
  },
};
