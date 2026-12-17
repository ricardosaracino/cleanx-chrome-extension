import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { renderPrivacyPage } from '../../scripts/privacy.ts';

const template = await readFile('src/ui/privacy.html', 'utf8');

test('policy headings and paragraphs render as escaped text', () => {
  const markdown = [
    '# One & <Two>',
    'Last updated today',
    '## "Local" & private',
    "A <script> isn't markup. $1",
  ].join('\r\n\r\n');
  const html = renderPrivacyPage(template, markdown);
  assert.ok(html.includes('<title>One &amp; &lt;Two&gt;</title>'));
  assert.ok(html.includes('<h1>One &amp; &lt;Two&gt;</h1>'));
  assert.ok(html.includes('<p>Last updated today</p>'));
  assert.ok(html.includes('<h2>&quot;Local&quot; &amp; private</h2>'));
  assert.ok(html.includes('<p>A &lt;script&gt; isn&#39;t markup. $1</p>'));
  assert.throws(() => renderPrivacyPage(template, ''), /title/);
});

test('only HTTPS policy links become anchors and open independently', () => {
  const html = renderPrivacyPage(
    template,
    '# Policy\n\n[Help & contact](https://example.com/?a=1&b=2) [Other](data:text/plain,hello)',
  );
  assert.ok(html.includes(
    '<a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Help &amp; contact</a>',
  ));
  assert.equal(html.match(/<a /g)?.length, 1);
});
