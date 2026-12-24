import { bulletList, inlineMarkdown, listItems, normalizeSpace } from '../lib/markdown.js';

const ORIGIN = 'https://jobs.ilo.org';
const ORGANIZATION = 'International Labour Organization (ILO)';
const PROFILE = 'Your profile';
const CONDITIONS = 'Conditions of employment';
const RECRUITMENT = 'Recruitment process';

// Organizations hosted by the ILO, by the department their offers are published under.
const HOSTED_ORGANIZATIONS = { ISSA: 'International Social Security Association (ISSA)' };

// [label in the file, label on the page in lower case, without its note in parentheses].
const FACTS = [
  ['Vacancy no.', 'vacancy no.'],
  ['Job ID', 'job id'],
  ['Grade', 'grade'],
  ['Publication date', 'publication date'],
  ['Application deadline', 'application deadline'],
  ['Contract type', 'contract type'],
  ['Contract duration', 'contract duration'],
  ['Department', 'department'],
  ['Organization Unit', 'organization unit'],
];
const PAGE_LABELS = new Set(['location', ...FACTS.map(([, pageLabel]) => pageLabel)]);

// Parts of the description that make up "Your profile". The first one only introduces the others.
const QUALIFICATIONS_PART = /qualifications|minimum requirements/i;
const QUALIFICATION_PART = /^(education|experience|languages?)\b/i;
const COMPETENCIES_PART = /competenc/i;
// A long part goes on under a heading without letters, or under the unused heading of the template.
const CONTINUED_PART = /^([^a-z]*|optional section.*)$/i;

const ELIGIBILITY = /eligible to apply|\bdivers(e|ity)\b|^(\\\*)?The recruitment process for/;
const BACKGROUND_CHECK = /sexual exploitation|background verification/i;

// A name in capitalized words, such as "Resources and Services".
const NAME = String.raw`[A-Z][\w'-]*(?:,? (?:(?:and|of|for|the) )?[A-Z][\w'-]*)*`;
const BRANCH = new RegExp(String.raw`\blocated in the (${NAME} Branch(?: \([A-Z]+\))?)`);
const SUPERVISOR = /\b(?:[Uu]nder the (?:direct |overall )?supervision of|reports? (?:directly )?to) (?:the )?([^.;,]+?)(?=[.;,]| and [a-z])/;

const SENTENCE_BREAK = /(?<=[.!?])(?<!\b(?:[A-Za-z]|No|Dr|Mr|Ms)\.)\s+(?=[A-Z])/;

// Marks the line breaks of a paragraph: it is not white space, so normalizeSpace keeps it.
const LINE_BREAK = '\uE000';

function countWords(text) {
  return text.split(' ').filter((word) => /\w/.test(word)).length;
}

function sentences(text) {
  return text.split(SENTENCE_BREAK);
}

// Straightens the quotes and escapes the asterisks of footnotes. Of the links, those to an e-mail
// address or to the sign-in page are reduced to their text.
function cleanDescriptions($) {
  const descriptions = $('.jobDisplay [itemprop="description"]');
  for (const node of descriptions.find('*').addBack().contents().toArray()) {
    if (node.type === 'text') {
      node.data = node.data.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*/g, '\\*');
    }
  }
  descriptions.find('a[href^="mailto:"], a[href*="/login"]').each((_, link) => {
    $(link).replaceWith($(link).contents());
  });
  return descriptions.toArray();
}

function paragraphLines($, nodes, options) {
  const copy = $('<div></div>').append($(nodes).clone());
  copy.find('br').replaceWith(LINE_BREAK);
  return inlineMarkdown($, copy.contents().toArray(), options).split(LINE_BREAK).map(normalizeSpace).filter(Boolean);
}

// Every item but the last ends with a semicolon, unless it ends with a colon or has several
// sentences, and the last one with a full stop.
function listBlock(items) {
  const last = items.length - 1;
  return bulletList(
    items.map((item, index) => {
      const text = item.replace(/[;,]\s+and$/, '');
      if (index < last && sentences(text).length === 1) return /[:;]$/.test(text) ? text : text.replace(/[.,]?$/, ';');
      return /[.!?:]$/.test(text) ? text : `${text.replace(/[;,]$/, '')}.`;
    }),
  );
}

// The content of the nodes, as { text } for a paragraph and { items } for a list. Consecutive lists
// are one list, a list of lists is taken apart, and so is a paragraph split by line breaks.
function pageContent($, nodes) {
  const content = [];
  let inline = [];
  const addItems = (items) => {
    if (content.at(-1)?.items) content.at(-1).items.push(...items);
    else if (items.length) content.push({ items });
  };
  const addParagraph = (paragraph) => {
    const lines = paragraphLines($, paragraph);
    if (lines.length > 2) {
      addItems(lines);
      return;
    }
    for (const text of lines) {
      const previous = content.at(-1);
      // An address on its own completes the paragraph that announces it.
      if (previous?.text?.endsWith(':') && /^\[(\S+)\]\(\1\)$/.test(text)) previous.text += ` ${text}`;
      else content.push({ text });
    }
  };
  const flushInline = () => {
    addParagraph(inline);
    inline = [];
  };
  const walk = (children) => {
    for (const node of children) {
      const element = $(node);
      if (node.name === 'ul' || node.name === 'ol') {
        flushInline();
        if (element.find('ul, ol').length) {
          for (const li of element.children('li').toArray()) {
            if ($(li).find('ul, ol').length) walk($(li).contents().toArray());
            else addItems(listItems($, $('<ul></ul>').append($(li).clone())));
            flushInline();
          }
        } else {
          addItems(listItems($, node));
        }
      } else if (node.name === 'p') {
        flushInline();
        addParagraph(element.contents().toArray());
      } else if (node.name === 'div') {
        flushInline();
        walk(element.contents().toArray());
        flushInline();
      } else {
        inline.push(node);
      }
    }
  };
  walk(nodes);
  flushInline();
  return content;
}

// The subheading a paragraph stands for, if any: a short label in bold, ending with a colon,
// numbered, or placed just before a list.
function subheading({ text }, next) {
  if (!text || !next) return null;
  const label = text.replace(/\*\*/g, '');
  const words = countWords(label);
  if (words > 12 || /[.!?;]$/.test(label)) return null;
  const isLabel = label.endsWith(':')
    ? words <= 4 || /^\*\*[^*]+\*\*$/.test(text)
    : /^\*\*[^*]+\*\*$/.test(text) || next.items || (/^\d+\. /.test(label) && !/^\d+\. /.test(next.text));
  return isLabel ? label.replace(/\s*:$/, '') : null;
}

function paragraph(text) {
  return sentences(text).length > 1 && /[\w)]$/.test(text) ? `${text}.` : text;
}

// The Markdown of the content, with subheadings of the given level. The sentences of a paragraph
// form a list under a numbered subheading, or everywhere with asList: true.
function contentBlocks(content, level, { asList = false } = {}) {
  const blocks = [];
  let splitSentences = asList;
  let items = [];
  const flushItems = () => {
    if (items.length) blocks.push(listBlock(items));
    items = [];
  };
  content.forEach((entry, index) => {
    const label = subheading(entry, content[index + 1]);
    if (label) {
      flushItems();
      blocks.push(`${'#'.repeat(level)} ${label}`);
      splitSentences = asList || /^\d/.test(label);
    } else if (entry.items) {
      items.push(...entry.items);
    } else if (splitSentences && !entry.text.endsWith(':')) {
      items.push(...sentences(entry.text));
    } else {
      flushItems();
      blocks.push(paragraph(entry.text));
    }
  });
  flushItems();
  return blocks;
}

// "Label: value" lines at the top of the page, by label in lower case. A note in the label, as in
// "Application deadline (midnight Geneva time)", follows the value. Their paragraphs are removed.
function takeFacts($, header) {
  const facts = new Map();
  for (const node of $(header).children('p').toArray()) {
    for (const line of paragraphLines($, $(node).contents().toArray(), { plain: true })) {
      const [, label, note, value] = line.match(/^([^:(]+?)\s*(\([^)]*\))?\s*:\s*(.+)$/) ?? [];
      if (!PAGE_LABELS.has(label?.toLowerCase())) continue;
      facts.set(label.toLowerCase(), [value, note].filter(Boolean).join(' '));
      $(node).remove();
    }
  }
  return facts;
}

// The parts of the description, each introduced by an h2 whose text is in the element after its
// parent.
function pageParts($, description) {
  const parts = [];
  for (const h2 of $(description).find('h2').toArray()) {
    const heading = normalizeSpace($(h2).text()).replace(/^[IVX]+\. /, '').replace(/\s*:$/, '');
    const nodes = $(h2).parent().next().contents().toArray();
    if (parts.length && CONTINUED_PART.test(heading)) parts.at(-1).nodes.push(...nodes);
    else parts.push({ heading, nodes });
  }
  return parts.map(({ heading, nodes }) => ({ heading, content: pageContent($, nodes) }));
}

function descriptionSections(parts) {
  const sections = [];
  const profile = { heading: PROFILE, blocks: [] };
  for (const { heading, content } of parts) {
    const isQualification = QUALIFICATION_PART.test(heading);
    const isCompetencies = COMPETENCIES_PART.test(heading);
    if (!isQualification && !isCompetencies && !QUALIFICATIONS_PART.test(heading)) {
      sections.push({ heading, blocks: contentBlocks(content, 3) });
      continue;
    }
    if (!sections.includes(profile)) sections.push(profile);
    if (isQualification) {
      profile.blocks.push(`#### ${heading}`, ...contentBlocks(content, 5, { asList: true }));
    } else if (isCompetencies && content.length && subheading(content[0], content[1])) {
      // Competencies already grouped under subheadings.
      profile.blocks.push(...contentBlocks(content, 3));
    } else {
      profile.blocks.push(`### ${heading}`, ...contentBlocks(content, 4));
    }
  }
  if (!sections.includes(profile)) sections.push(profile);
  return sections;
}

// "Conditions of employment" and "Recruitment process", from the text at the top of the page, which
// has no headings, and from the text at the bottom.
function closingSections(headerContent, footerContent) {
  const nature = [];
  const eligibility = [];
  const backgroundCheck = [];
  for (const entry of headerContent) {
    (entry.items || ELIGIBILITY.test(entry.text) ? eligibility : nature).push(entry);
  }
  const conditions = [];
  const important = [];
  const apply = [];
  const others = [];
  let target = conditions;
  let groupList = important;
  footerContent.forEach((entry, index) => {
    const label = subheading(entry, footerContent[index + 1]);
    if (label === CONDITIONS) {
      target = conditions;
      groupList = important;
    } else if (label === RECRUITMENT) {
      target = apply;
      groupList = others;
    } else if (label) {
      target = [];
      groupList.push({ heading: label, content: target });
    } else if (BACKGROUND_CHECK.test(entry.text)) {
      backgroundCheck.push(entry);
    } else if (target === conditions && ELIGIBILITY.test(entry.text)) {
      eligibility.push(entry);
    } else {
      target.push(entry);
    }
  });
  const group = (heading, content) => (content.length ? [`### ${heading}`, ...contentBlocks(content, 4)] : []);
  const groups = (list) => list.flatMap(({ heading, content }) => group(heading, content));
  return [
    {
      heading: CONDITIONS,
      blocks: [...contentBlocks(conditions, 3), ...group('Nature of the appointment', nature), ...groups(important)],
    },
    {
      heading: RECRUITMENT,
      blocks: [
        ...group('Eligibility', eligibility),
        ...group('How to apply', apply),
        ...group('Background verification', backgroundCheck),
        ...groups(others),
      ],
    },
  ];
}

export default {
  id: 'ilo',
  name: 'ILO',
  urlFormat: `${ORIGIN}/job/<title>/<number>-en_GB`,
  hosts: ['jobs.ilo.org'],
  // The site also gives each offer a longer number, without language, which redirects to this one.
  path: /^\/job\/[^/]+\/\d+(-en_GB)?\/?$/,
  layout: {
    summaryTable: { heading: 'At a glance', columns: ['Item', 'Detail'] },
    separator: '---',
  },

  extract($, url) {
    const [header, description, footer] = cleanDescriptions($);
    const facts = takeFacts($, header);
    const text = normalizeSpace($(description).text());
    const number = facts.get('vacancy no.');
    const hosted = HOSTED_ORGANIZATIONS[facts.get('department')];
    const location = facts.get('location');

    return {
      title: normalizeSpace($('.jobDisplay [itemprop="title"]').text()),
      intro: [`> **Source :** [jobs.ilo.org – ILO Jobs${number ? `, vacancy no. ${number}` : ''}](${ORIGIN}${new URL(url).pathname})`],
      summary: [
        ['Organization', hosted ? `${ORGANIZATION} – ${hosted}` : ORGANIZATION],
        ...FACTS.map(([label, pageLabel]) => [label, facts.get(pageLabel)]),
        ['Branch', text.match(BRANCH)?.[1]],
        ['Reporting to', text.match(SUPERVISOR)?.[1]],
        ['Location', location],
      ],
      sections: [
        ...descriptionSections(pageParts($, description)),
        ...closingSections(pageContent($, $(header).contents().toArray()), pageContent($, $(footer).contents().toArray())),
        { heading: 'Location', blocks: [location].filter(Boolean) },
      ],
    };
  },
};
