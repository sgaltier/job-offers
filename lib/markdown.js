// HTML-to-Markdown helpers shared by site profiles, and rendering of the extracted offer.

export function normalizeSpace(text) {
  return text.replace(/\u200B/g, '').replace(/\s+/g, ' ').trim();
}

// With plain: true, bold, italics and links are reduced to their text.
export function inlineMarkdown($, nodes, { plain = false } = {}) {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += node.data;
    } else if (node.type === 'tag') {
      const inner = inlineMarkdown($, $(node).contents().toArray(), { plain });
      const trimmed = inner.trim();
      if (node.name === 'br') {
        out += ' ';
      } else if (!trimmed || plain) {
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

export function listItems($, list, options) {
  return $(list)
    .children('li')
    .toArray()
    .map((li) => normalizeSpace(inlineMarkdown($, $(li).contents().toArray(), options)))
    .filter(Boolean);
}

export function bulletList(items) {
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

function summaryTable({ heading, columns }, rows) {
  const cell = (text) => text.replace(/\|/g, '\\|');
  return [
    `## ${heading}`,
    '',
    `| ${columns.join(' | ')} |`,
    `|${columns.map(() => '---').join('|')}|`,
    ...rows.map(([label, value]) => `| **${cell(label)}** | ${cell(value)} |`),
  ].join('\n');
}

// Builds the Markdown document from what a site profile extracted (see docs/architecture.md).
export function renderOffer(site, { title, intro = [], summary, notes = [], sections }) {
  if (!title) {
    throw new Error(`This page is not a ${site.name} job offer (no job title found).`);
  }
  const layout = site.layout ?? {};
  const rows = summary.filter(([label, value]) => {
    if (!value) console.error(`Warning: field "${label}" not found on the page.`);
    return Boolean(value);
  });
  const body = [];
  const summaryBlocks = [...notes];
  if (rows.length) {
    summaryBlocks.unshift(
      layout.summaryTable
        ? summaryTable(layout.summaryTable, rows)
        : bulletList(rows.map(([label, value]) => `${label}: ${value}`)),
    );
  }
  if (summaryBlocks.length) body.push(summaryBlocks.join('\n\n'));
  for (const section of sections) {
    if (section.blocks?.length) {
      body.push(`## ${section.heading}\n\n${section.blocks.join('\n\n')}`);
    } else if (section.items?.length) {
      body.push(`## ${section.heading}\n${bulletList(section.items)}`);
    } else {
      console.error(`Warning: section "${section.heading}" not found on the page.`);
    }
  }
  const header = [`# ${title}`, ...intro].join('\n\n');
  const separator = layout.separator ? `\n\n${layout.separator}\n\n` : '\n\n';
  return `${[header, body.join(separator)].filter(Boolean).join('\n\n')}\n`;
}
