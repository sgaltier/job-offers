import { bulletList, inlineMarkdown, listItems, normalizeSpace } from '../lib/markdown.js';

const ORIGIN = 'https://e-recruitment.unitar.org';
const DESCRIPTION = 'Description of the vacancy';
const PROFILE = 'Your profile';

// Named paragraphs of the page that open a section of their own. Other named paragraphs are
// subheadings of the section before them, except those in MOVED_PARAGRAPHS.
const SECTION_PARAGRAPHS = ['Accountabilities', 'Special Notice', 'Considerations'];
const MOVED_PARAGRAPHS = new Map([['Competencies', PROFILE]]);

// [label in the file, label on the page]
const FACTS = [
  ['Start date for applications', 'Start date for applications'],
  ['Deadline for submission of applications', 'Deadline for submission of applications'],
  ['Category of position', 'Category of position'],
  ['Duration of the contract', 'Duration of the contract'],
  ['Number of positions', 'Number of position for this vacancy'],
  ['Organizational Unit', 'Organizational Unit'],
  ['Qualification requirements', 'Qualification requirements'],
  ['Minimum years of experience', 'Minimum years of experience'],
  ['Duty Station', 'Duty Station'],
  ['Workflow application', 'Workflow application'],
  ['Request specific qualification?', 'Request specific qualification?'],
  ['Notify the hiring manager of the publication of the vacancy', 'Notify the hiring manager of the publication of the vacancy'],
];

function straightQuotes(text) {
  return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
}

function headingName(text) {
  return normalizeSpace(text).replace(/\s*:$/, '');
}

// A list of definitions ("**Integrity:** …") keeps its punctuation. In other lists, every item but
// the last ends with a semicolon instead of a full stop.
function listBlock($, list) {
  const items = listItems($, list);
  const definitions = $(list)
    .children('li')
    .toArray()
    .every((li) => $(li).contents().filter((_, node) => node.type !== 'text' || node.data.trim()).first().is('strong, b'));
  if (definitions) return bulletList(items);
  return bulletList(items.map((item, index) => (index < items.length - 1 ? item.replace(/\.$/, ';') : item)));
}

// Free text of the page. A paragraph holding only bold text is a subheading of the given level,
// and so is the bold text of a list item that holds a nested list, followed by that list.
// A paragraph entirely in italics is taken as plain text.
function contentBlocks($, container, level) {
  const blocks = [];
  let inline = [];
  const flushInline = () => {
    const text = normalizeSpace(inlineMarkdown($, inline));
    if (text) blocks.push(text);
    inline = [];
  };
  for (const node of $(container).contents().toArray()) {
    if (node.type !== 'tag' || !['p', 'div', 'ul', 'ol'].includes(node.name)) {
      inline.push(node);
      continue;
    }
    flushInline();
    const element = $(node);
    if (node.name === 'div') {
      blocks.push(...contentBlocks($, node, level));
    } else if (node.name === 'p') {
      const text = normalizeSpace(element.text());
      if (!text) continue;
      if (headingName(text) === normalizeSpace(element.children('strong, b').text())) {
        blocks.push(`${'#'.repeat(level)} ${headingName(text)}`);
      } else if (text === normalizeSpace(element.children('em, i').text())) {
        blocks.push(text);
      } else {
        blocks.push(normalizeSpace(inlineMarkdown($, element.contents().toArray())));
      }
    } else if (element.children('li').children('ul, ol').length) {
      for (const li of element.children('li').toArray()) {
        const heading = headingName($(li).clone().children('ul, ol').remove().end().text());
        if (heading) blocks.push(`${'#'.repeat(level)} ${heading}`);
        for (const list of $(li).children('ul, ol').toArray()) blocks.push(listBlock($, list));
      }
    } else if (listItems($, node).length) {
      blocks.push(listBlock($, node));
    }
  }
  flushInline();
  return blocks;
}

// The page's text paragraphs, each with its name (without the colon) and its blocks, the
// blocks of an unnamed paragraph being titled by the field around it.
function paragraphs($, field) {
  return $(field)
    .find('.paragraph--type--section-text')
    .filter((_, paragraph) => $(paragraph).parents('.paragraph--type--section-text').length === 0)
    .toArray()
    .map((paragraph) => ({
      name: headingName($(paragraph).children('.field--name-field-name').text()),
      body: $(paragraph).children('.field--name-field-description'),
    }));
}

function requirementBlocks($, article) {
  return article
    .find('.requirements .card')
    .toArray()
    .flatMap((card) => {
      const heading = headingName($(card).children('.card-header').text());
      return [...(heading ? [`### ${heading}`] : []), ...contentBlocks($, $(card).children('.card-body'), 4)];
    });
}

function fact($, article, label) {
  const field = article
    .find('.tags .field')
    .filter((_, element) => normalizeSpace($(element).children('.field__label').first().text()) === label)
    .first();
  const value = field
    .find('.field__item')
    .toArray()
    .map((item) => normalizeSpace($(item).text()))
    .filter(Boolean)
    .join(', ');
  const zone = normalizeSpace(field.children('.gmt-geneva-time').text()).replace(/^(.*?)\s*\((.*)\)$/, '$1, $2');
  return value && zone ? `${value} (${zone})` : value;
}

export default {
  id: 'unitar',
  name: 'UNITAR',
  urlFormat: `${ORIGIN}/vacancies/<vacancy>`,
  hosts: ['e-recruitment.unitar.org'],
  path: /^\/vacancies\/[^/]+\/?$/,
  cookieEnv: 'UNITAR_COOKIE',
  layout: {
    summaryTable: { heading: 'At a glance', columns: ['Item', 'Detail'] },
    separator: '---',
  },

  extract($, url) {
    const article = $('article.node--type-vacancy');
    const title = normalizeSpace($('#block-unitar-hr-page-title h1').text());
    const code = normalizeSpace(article.find('.vacancy-code').text());
    const source = `${ORIGIN}${new URL(url).pathname}`;

    const sections = new Map([[DESCRIPTION, []]]);
    const addParagraphs = (field) => {
      let current = DESCRIPTION;
      for (const { name, body } of paragraphs($, field)) {
        if (SECTION_PARAGRAPHS.includes(name)) {
          current = name;
          sections.set(name, contentBlocks($, body, 3));
        } else if (MOVED_PARAGRAPHS.has(name)) {
          const target = MOVED_PARAGRAPHS.get(name);
          sections.set(target, [...(sections.get(target) ?? []), `### ${name}`, ...contentBlocks($, body, 4)]);
        } else {
          sections.get(current).push(...(name ? [`### ${name}`] : []), ...contentBlocks($, body, name ? 4 : 3));
        }
      }
    };
    addParagraphs(article.find('.description .field--name-field-paragraphs'));
    sections.set(PROFILE, [...requirementBlocks($, article), ...(sections.get(PROFILE) ?? [])]);
    addParagraphs(article.find('.field--name-field-paragraphs-custom').first());

    return {
      title,
      intro: [`> **Source :** [e-recruitment.unitar.org – UNITAR e-recruitment${code ? `, vacancy ${code}` : ''}](${source})`],
      summary: [
        ['Vacancy number', code],
        ['Grade', title.match(/\s[–-]\s*([A-Z]+-?\d+)$/)?.[1]],
        ...FACTS.map(([label, pageLabel]) => [label, straightQuotes(fact($, article, pageLabel))]),
      ],
      sections: [
        ...[DESCRIPTION, 'Accountabilities', PROFILE, 'Special Notice', 'Considerations'].map((heading) => ({
          heading,
          blocks: (sections.get(heading) ?? []).map(straightQuotes),
        })),
        {
          heading: 'How to apply',
          blocks: contentBlocks($, article.find('.field--name-field-how-to-apply > .field__item'), 3).map(straightQuotes),
        },
        { heading: 'Duty Station', blocks: [fact($, article, 'Duty Station')].filter(Boolean) },
      ],
    };
  },
};
