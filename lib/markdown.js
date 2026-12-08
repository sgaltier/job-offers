// HTML-to-Markdown helpers shared by site profiles, and rendering of the extracted offer.

export function normalizeSpace(text) {
  return text.replace(/\s+/g, ' ').trim();
}

export function inlineMarkdown($, nodes) {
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

export function listItems($, list) {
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
export function richTextBlocks($, containers) {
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

// Builds the Markdown document from what a site profile extracted (see docs/architecture.md).
export function renderOffer(site, { title, summary, sections }) {
  if (!title) {
    throw new Error(`This page is not a ${site.name} job offer (no job title found).`);
  }
  const parts = [`# ${title}`];
  const summaryItems = summary.flatMap(([label, value]) => {
    if (value) return [`${label}: ${value}`];
    console.error(`Warning: field "${label}" not found on the page.`);
    return [];
  });
  if (summaryItems.length) parts.push(bulletList(summaryItems));
  for (const section of sections) {
    if (section.blocks?.length) {
      parts.push(`## ${section.heading}\n\n${section.blocks.join('\n\n')}`);
    } else if (section.items?.length) {
      parts.push(`## ${section.heading}\n${bulletList(section.items)}`);
    } else {
      console.error(`Warning: section "${section.heading}" not found on the page.`);
    }
  }
  return `${parts.join('\n\n')}\n`;
}
