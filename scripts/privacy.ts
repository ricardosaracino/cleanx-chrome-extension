function escapeHTML(text: string): string {

  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// The policy uses a title, section headings, paragraphs and inline HTTPS links.
export function renderPrivacyPage(template: string, markdown: string): string {

  const [heading, ...blocks] = markdown.trim().split(/\r?\n\s*\r?\n/);

  if (!heading?.startsWith('# ')) {
    throw new Error('PRIVACY.md must start with a title');
  }

  const title = escapeHTML(heading.slice(2));

  const content = blocks.map((block) => {

    if (block.startsWith('## ')) {
      return `<h2>${escapeHTML(block.slice(3))}</h2>`;
    }

    const text = escapeHTML(block).replace(
      /\[([^\]]+)\]\((https:\/\/[^\s()]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    );

    return `<p>${text}</p>`;
  });

  const policy = [`<h1>${title}</h1>`, ...content].join('\n      ');

  return template
    .replace('{{title}}', () => title)
    .replace('<!-- privacy-policy -->', () => policy);
}
