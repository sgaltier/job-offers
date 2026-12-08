import { bulletList, inlineMarkdown, listItems, normalizeSpace } from '../lib/markdown.js';

const OFFER_URL = 'https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/';
const SECTIONS = ['Votre mission', 'Votre profil', 'Vos avantages', 'Observations', 'Lieu de travail'];
const BLOCK_TAGS = new Set(['div', 'p', 'ul', 'ol']);

function plainText($, node) {
  return normalizeSpace(inlineMarkdown($, $(node).contents().toArray(), { plain: true }));
}

function isBlock(node) {
  return node.type === 'tag' && BLOCK_TAGS.has(node.name);
}

// The site's editor nests blocks freely. Paragraphs and lists are separated by a blank line,
// consecutive lines of text (div) by a line break, as on the page; an empty block ends the
// current paragraph, and a block holding only bold text is a subheading, unless it is a sentence.
function contentBlocks($, container) {
  const blocks = [];
  let lines = [];
  const endParagraph = () => {
    if (lines.length) blocks.push(lines.join('\n'));
    lines = [];
  };
  const walk = (element) => {
    let inline = [];
    const flushInline = () => {
      const text = normalizeSpace(inlineMarkdown($, inline, { plain: true }));
      if (text) lines.push(text);
      inline = [];
    };
    for (const node of $(element).contents().toArray()) {
      if (!isBlock(node)) {
        inline.push(node);
        continue;
      }
      flushInline();
      const text = plainText($, node);
      if (node.name === 'ul' || node.name === 'ol') {
        endParagraph();
        const items = listItems($, node, { plain: true });
        if (items.length) blocks.push(bulletList(items));
      } else if ($(node).contents().toArray().some(isBlock)) {
        walk(node);
      } else if (!text) {
        endParagraph();
      } else if (text === normalizeSpace($(node).children('strong, b').text()) && !/[.!?]$/.test(text)) {
        endParagraph();
        blocks.push(`### ${text}`);
      } else if (node.name === 'p') {
        endParagraph();
        blocks.push(text);
      } else {
        lines.push(text);
      }
    }
    flushInline();
  };
  walk(container);
  endParagraph();
  return blocks;
}

function asideValue($, label) {
  return normalizeSpace(
    $('aside .text-body-medium')
      .filter((_, element) => normalizeSpace($(element).prev().text()) === label)
      .first()
      .text(),
  );
}

export default {
  id: 'ge',
  name: 'State of Geneva',
  urlFormat: `${OFFER_URL}<number>`,
  hosts: ['www.ge.ch'],
  path: /^\/offres-emploi-etat-geneve\/liste-offres\/\d+\/?$/,
  layout: {
    summaryTable: { heading: 'En bref', columns: ['Élément', 'Détail'] },
    separator: '---',
  },

  extract($, url) {
    const content = $('#block-gech-front-content');
    const number = new URL(url).pathname.match(/(\d+)\/?$/)[1];

    const bodies = new Map(
      content
        .find('.rich-content > h2')
        .toArray()
        .map((heading) => [normalizeSpace($(heading).text()), $(heading).next('.text-body-large')]),
    );
    const sections = SECTIONS.map((heading) => ({
      heading,
      blocks: bodies.has(heading) ? contentBlocks($, bodies.get(heading)) : [],
    }));

    const fact = (label) => {
      const paragraph = content
        .find('p')
        .filter((_, element) => normalizeSpace($(element).children('span.text-label-large').text()) === `${label} :`)
        .first()
        .clone();
      paragraph.children('span.text-label-large').remove();
      return normalizeSpace(paragraph.text());
    };

    return {
      title: normalizeSpace($('#block-gech-front-page-title h1').text()),
      intro: [`> **Source :** [ge.ch – Offres d'emploi de l'État de Genève, offre n° ${number}](${OFFER_URL}${number})`],
      summary: [
        ['Date de publication', normalizeSpace(content.find('p.text-label-large').first().text()).replace(/^Date de publication\s*:\s*/, '')],
        ...["Rémunération", "Taux d'activité", 'Type de contrat', "Délai d'inscription", 'Entrée en fonction'].map((label) => [label, fact(label)]),
        ['Lieu de travail', sections.find((section) => section.heading === 'Lieu de travail').blocks.join(' ')],
        ['Auteur', asideValue($, 'Auteur')],
        ['Mise à jour', asideValue($, 'Mise à jour')],
      ],
      sections,
    };
  },
};
