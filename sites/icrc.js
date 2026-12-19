import { bulletList, inlineMarkdown, listItems, normalizeSpace } from '../lib/markdown.js';

const ORIGIN = 'https://careers.icrc.org';
const ORGANIZATION = 'International Committee of the Red Cross (ICRC)';
const PROFILE = 'Your profile';
const VALUES = 'Our Values';
const HOW_TO_APPLY = 'How to Apply';

// Parts of the page placed under the first one ("About the ICRC"), and those that make up
// "Your profile".
const ABOUT_PART = /^(context|purpose)\b/i;
const PROFILE_PART = /profile|background|skills|competenc|education|experience|certification|qualification|language/i;
const FACTS_PART = /^additional information$/i;
const VALUES_PART = /^our values$/i;

// [label in the file, labels on the page in lower case]. Facts of the page not listed here follow
// them, in the order of the page.
const FACTS = [
  ['Type of contract', ['contract type', 'type of contract']],
  ['Length of assignment', ['length of assignment']],
  ['Activity rate', ['activity rate', 'working rate']],
  ['Start date', ['start date', 'starting date']],
  ['Application deadline', ['application deadline']],
  ['Recruiter', ['recruiter']],
];

// Marks the line breaks of a paragraph: it is not white space, so normalizeSpace keeps it.
const LINE_BREAK = '\uE000';

// The site pads some values with U+FFA0, a filler character that is not white space.
function cleanText(text) {
  return normalizeSpace(text.replace(/\uFFA0/g, ' '));
}

function sentenceCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function textLines($, node) {
  const copy = $('<div></div>').append($(node).clone());
  copy.find('br').replaceWith(LINE_BREAK);
  return inlineMarkdown($, copy.contents().toArray()).split(LINE_BREAK).map(cleanText).filter(Boolean);
}

function isBold($, node) {
  return !cleanText($(node).clone().find('strong, b').remove().end().text());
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

// The paragraphs and lists of a part, divs being only wrappers.
function partElements($, nodes) {
  return nodes.flatMap((node) => {
    if (node.type === 'tag' && node.name === 'div') return partElements($, $(node).contents().toArray());
    return (node.type === 'tag' || node.data.trim()) && cleanText($(node).text()) ? [node] : [];
  });
}

// Free text of a part. A short paragraph entirely in bold, not ending like a sentence, is a
// subheading of the given level, and a paragraph split by line breaks is a list.
function partBlocks($, elements, level) {
  return elements.flatMap((element) => {
    if (element.name === 'ul' || element.name === 'ol') {
      const items = listItems($, element);
      return items.length ? [listBlock(items)] : [];
    }
    const lines = textLines($, element);
    if (lines.length > 1) return [listBlock(lines)];
    const text = cleanText($(element).text());
    if (element.type === 'tag' && isBold($, element) && text.split(' ').length <= 12 && !/[.!?]$/.test(text)) {
      return [`${'#'.repeat(level)} ${text.replace(/\s*:$/, '')}`];
    }
    return lines;
  });
}

// The parts of the description, each introduced by an h2 whose text is in the element after its
// parent. A heading without letters, such as ".", continues the part before it.
function pageParts($) {
  const parts = [];
  for (const h2 of $('.jobDisplay .jobdescription h2').toArray()) {
    const heading = cleanText($(h2).text());
    const elements = partElements($, $(h2).parent().next().contents().toArray());
    if (/[a-z]/i.test(heading) || !parts.length) parts.push({ heading, elements });
    else parts.at(-1).elements.push(...elements);
  }
  return parts;
}

// "Label: value" fields of the side column, by label in lower case.
function sideDetails($) {
  const details = new Map();
  for (const label of $('.jobColumnTwo .joblayouttoken-label').toArray()) {
    const value = cleanText($(label).next().text());
    if (value) details.set(cleanText($(label).text()).replace(/\s*:$/, '').toLowerCase(), value);
  }
  return details;
}

// "Additional Information" holds a list of "Label: value" facts, then paragraphs: a call to apply
// goes to "How to Apply", the other ones to "Our Values".
function additionalInformation($, elements) {
  const facts = new Map();
  const values = [];
  const apply = [];
  for (const element of elements) {
    if (element.name === 'ul' || element.name === 'ol') {
      const others = [];
      for (const li of $(element).children('li').toArray()) {
        const [, label, value] = cleanText($(li).text()).match(/^([^:]{2,40}?)\s*:\s*(.+)$/) ?? [];
        if (label) facts.set(label.toLowerCase(), value);
        else others.push(cleanText(inlineMarkdown($, $(li).contents().toArray())));
      }
      if (others.length) values.push(listBlock(others));
    } else {
      for (const block of partBlocks($, [element], 3)) (/\bapply\b/i.test(block) ? apply : values).push(block);
    }
  }
  return { facts, values, apply };
}

// "Geneva (GVA)" from the side column and "Geneva, Switzerland" from the facts give
// "Geneva (GVA), Switzerland".
function location(place, address) {
  if (!place || !address) return place ?? address;
  const [city, ...rest] = address.split(/,\s*/);
  return place.startsWith(city) ? [place, ...rest].join(', ') : address;
}

export default {
  id: 'icrc',
  name: 'ICRC',
  urlFormat: `${ORIGIN}/job/<title>/<number>/`,
  hosts: ['careers.icrc.org'],
  path: /^\/job\/[^/]+\/\d+\/?$/,
  layout: {
    summaryTable: { heading: 'At a glance', columns: ['Item', 'Detail'] },
    separator: '---',
  },

  extract($, url) {
    const title = $('.jobDisplay .jobdescription').length ? cleanText($('meta[property="og:title"]').attr('content') ?? '') : '';
    // The links lead to general pages of the site, with words such as "click here": only their text is kept.
    $('.jobDisplay .jobdescription a, .cubeHowApply a').each((_, link) => {
      $(link).replaceWith($(link).contents());
    });
    // The requisition number is given as the postal code of the address: "Geneva (GVA), CH, 34575".
    const number = ($('meta[itemprop="streetAddress"]').attr('content') ?? '').match(/,\s*(\d+)$/)?.[1];
    const details = sideDetails($);
    const parts = pageParts($);
    const text = cleanText($('.jobDisplay .jobdescription').text());

    const sections = [];
    const profile = { heading: PROFILE, blocks: [] };
    const values = { heading: VALUES, blocks: [] };
    let additional = { facts: new Map(), values: [], apply: [] };
    parts.forEach(({ heading, elements }, index) => {
      if (index === 0) {
        sections.push({ heading, blocks: partBlocks($, elements, 3) });
      } else if (ABOUT_PART.test(heading)) {
        sections[0].blocks.push(`### ${heading}`, ...partBlocks($, elements, 4));
      } else if (FACTS_PART.test(heading)) {
        additional = additionalInformation($, elements);
      } else if (VALUES_PART.test(heading)) {
        if (!sections.includes(values)) sections.push(values);
        values.blocks.push(...partBlocks($, elements, 3));
      } else if (PROFILE_PART.test(heading)) {
        if (!sections.includes(profile)) sections.push(profile);
        profile.blocks.push(`### ${heading}`, ...partBlocks($, elements, 4));
      } else {
        sections.push({ heading, blocks: partBlocks($, elements, 3) });
      }
    });
    if (!sections.includes(profile)) sections.push(profile);
    if (!sections.includes(values)) sections.push(values);
    values.blocks.push(...additional.values);

    const fact = (labels) => labels.map((label) => details.get(label) ?? additional.facts.get(label)).find(Boolean);
    const knownLabels = new Set(['location', ...FACTS.flatMap(([, labels]) => labels)]);
    const otherFacts = [...additional.facts].filter(([label]) => !knownLabels.has(label)).map(([label, value]) => [sentenceCase(label), value]);
    const place = location(details.get('location'), additional.facts.get('location'));
    const howToApply = $('.cubeHowApply h4')
      .first()
      .nextAll('p')
      .toArray()
      .flatMap((paragraph) => partBlocks($, [paragraph], 3));

    return {
      title,
      intro: [`> **Source :** [careers.icrc.org – ICRC Careers, ${title}${number ? ` (${number})` : ''}](${ORIGIN}${new URL(url).pathname})`],
      summary: [
        ['Organization', ORGANIZATION],
        ['Title', details.get('title')],
        ['Job family', details.get('job family')],
        ['Programme', text.match(/\b((?:[A-Z][\w-]*|\([A-Z0-9]+\))(?: (?:[A-Z][\w-]*|\([A-Z0-9]+\)))* Programme)\b/)?.[1]],
        ['Reporting to', text.match(/\breports to (?:the )?([^.;]+?)\./)?.[1]],
        ...FACTS.map(([label, labels]) => [label, fact(labels)]),
        ...otherFacts,
        ['Location', place],
      ],
      sections: [
        ...sections,
        { heading: HOW_TO_APPLY, blocks: [...howToApply, ...additional.apply] },
        { heading: 'Location', blocks: [place].filter(Boolean) },
      ],
    };
  },
};
