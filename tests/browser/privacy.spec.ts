import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { expectedFontStack, launchCleanX, popupViewport } from '../support/extension.ts';

for (const [surface, width] of [
  ['options', 1280],
  ['popup', 320],
] as const) {
  test(`${surface} opens the bundled privacy policy offline at ${width}px`, async () => {
    const app = await launchCleanX();
    try {
      const external: string[] = [];
      app.context.on('request', (request) => {
        if (/^https?:/.test(request.url())) {
          external.push(request.url());
        }
      });
      await app.context.setOffline(true);
      const base = `chrome-extension://${app.id}/`;
      const source = app.settings;
      await source.setViewportSize(surface === 'popup' ? popupViewport : { width: 320, height: 590 });
      await source.goto(`${base}${surface}.html`);
      await source.locator('#enabled:enabled').waitFor();
      const link = source.getByRole('link', { name: 'Private by design' });
      await expect(link).toHaveAttribute('href', 'privacy.html');
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(link).toHaveCSS('font-size', '13px');
      await expect(link).toHaveCSS('font-weight', '400');
      await expect(link).toHaveCSS('gap', '5px');
      await expect(link.locator('svg')).toHaveCSS('width', '14px');
      await expect(link.locator('svg')).toHaveCSS('height', '14px');
      await expect(link.locator('svg')).toHaveCSS('fill', 'none');
      const footer = source.locator('footer');
      await expect(footer).toHaveCSS('border-top-width', '0px');
      await expect(footer.locator(':scope > *')).toHaveCount(2);
      const version = footer.locator('#version');
      await expect(version).toHaveText(
        await source.evaluate(() => `v${chrome.runtime.getManifest().version}`),
      );
      await source.evaluate(() => document.fonts.ready);
      const row = (await footer.boundingBox())!;
      const badge = (await version.boundingBox())!;
      const privacy = (await link.boundingBox())!;
      expect(badge.x).toBeCloseTo(row.x);
      expect(privacy.x + privacy.width).toBeCloseTo(row.x + row.width);
      expect(badge.y + badge.height / 2).toBeCloseTo(privacy.y + privacy.height / 2, 1);
      await link.hover();
      await expect(link).toHaveCSS('color', 'rgb(29, 155, 240)');
      await expect(link).toHaveCSS('text-decoration-line', 'underline');

      const [policy] = await Promise.all([
        app.context.waitForEvent('page'),
        link.click(),
      ]);
      await policy.waitForURL(`${base}privacy.html`);
      await expect(source).toHaveURL(`${base}${surface}.html`);
      expect(await policy.evaluate(() => window.opener === null)).toBe(true);
      await policy.setViewportSize({ width, height: 800 });
      await expect(policy.locator('nav, dialog, script')).toHaveCount(0);

      const markdown = await readFile('PRIVACY.md', 'utf8');
      await expect(policy.locator('main')).toHaveText(
        markdown.replace(/^#{1,2} /gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'),
      );
      const title = policy.getByRole('heading', { level: 1 });
      await expect(title).toHaveText('CleanX Privacy Policy');
      await expect(policy).toHaveTitle('CleanX Privacy Policy');
      await expect(title).toHaveCSS('font-size', width === 320 ? '24px' : '34px');
      await expect(title).toHaveCSS('font-weight', '700');
      await expect(policy.locator('h1 + p')).toHaveText(/^Last updated /);
      await expect(policy.locator('h1 + p')).toHaveCSS('font-size', '14px');
      const sections = policy.getByRole('heading', { level: 2 });
      await expect(sections).toHaveText([
        'What the extension reads',
        'Who receives requests',
        'What stays on your device',
        'Your controls',
        'Contact',
      ]);
      await expect(sections.first()).toHaveCSS('font-size', '20px');
      await expect(sections.first()).toHaveCSS('font-weight', '700');
      const intro = policy.locator('h1 + p + p');
      await expect(intro).toHaveCSS('font-family', expectedFontStack);
      await expect(intro).toHaveCSS('font-size', '16px');
      await expect(intro).toHaveCSS('font-weight', '400');
      await expect(intro).toHaveCSS('line-height', '26.4px');
      const logo = policy.locator('main > img');
      await expect(logo).toHaveAttribute('src', 'icons/cleanx.svg');
      await expect(logo).toHaveCSS('display', 'inline');
      await expect(logo).toHaveCSS('width', '48px');
      await expect(logo).toHaveCSS('height', '48px');
      expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await expect(policy.getByRole('link')).toHaveCSS('color', 'rgb(29, 155, 240)');
      await expect(policy.getByRole('link')).toHaveAttribute(
        'href', 'https://github.com/ricardosaracino/cleanx-chrome-extension/issues',
      );
      const layout = await policy.evaluate(async () => {
        await document.fonts.ready;
        const root = document.documentElement;
        const main = document.querySelector('main')!.getBoundingClientRect();
        return {
          fontLoaded: [...document.fonts].some(
            (font) => font.family === 'Open Sans' && font.status === 'loaded',
          ),
          overflow: root.scrollWidth - root.clientWidth,
          centered: Math.abs(main.left + main.right - root.clientWidth) < 1,
          width: main.width,
        };
      });
      expect(layout).toEqual({
        fontLoaded: true,
        overflow: 0,
        centered: true,
        width: Math.min(width, 46 * 16) - 40,
      });
      expect(external).toEqual([]);
    } finally {
      await app.close();
    }
  });
}
