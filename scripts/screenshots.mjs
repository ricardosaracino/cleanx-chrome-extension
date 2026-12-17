import { copyFile, mkdir, writeFile } from 'node:fs/promises';

import { launchCleanX } from '../tests/support/extension.ts';

const screenshots = 'assets/screenshots';

const app = await launchCleanX();

try {

  await mkdir(`${screenshots}/store`, { recursive: true });
  await mkdir('release', { recursive: true });

  const page = app.settings;

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() =>
    chrome.storage.local.set({
      'cleanx.minimalLayout': true,
      'cleanx.timelineWidth': 750,
      'cleanx.hideViewCount': true,
      'cleanx.hideLikeCount': true,
      'cleanx.hideNav.calls': true,
      'cleanx.hideNav.creatorStudio': true,
      'cleanx.hideBio': true,
      'cleanx.hideMutualFollowers': true,
      'cleanx.hideFollowCount': true,
      'cleanx.hideGrokSummaries': true,
      'cleanx.openSans': true,
    }),
  );
  await page.locator('#minimalLayout:checked').waitFor();
  await page.evaluate(() => document.fonts.ready);

  // Use the rendered section order and include the header and footer just once.
  const sections = await page.locator('.settings-section').evaluateAll((elements) =>
    elements.map((section, index) => {

      const id = section.querySelector('h2').id.replace('heading-', '');

      const first = index === 0 ? document.querySelector('header') : section;

      const last = index === elements.length - 1 ? document.querySelector('footer') : section;

      const { x, width, top } = first.getBoundingClientRect();

      const { bottom } = last.getBoundingClientRect();

      const grid = section.querySelector('.nav-grid');

      const margin = 12;

      const y = Math.floor(top) - margin;

      return {
        name: id === 'distractions' ? 'counts' : id,
        clip: {
          x: x - margin,
          y,
          width: width + 2 * margin,
          height: Math.ceil(bottom) + margin - y,
        },
        // The store view focuses on the icon grid so the tall navigation card stays legible.
        storeBottom: grid
          ? grid.getBoundingClientRect().bottom
          : section.getBoundingClientRect().bottom + margin,
      };
    }),
  );

  const session = await app.context.newCDPSession(page);

  for (const [index, { name, clip, storeBottom }] of sections.entries()) {
    const filename = `${String(index + 1).padStart(2, '0')}-${name}.png`;

    await page.screenshot({ path: `${screenshots}/${filename}`, fullPage: true, clip });

    // Capture an 8:5 area at 1280×800 directly in Chromium, without stretching the UI.
    const height = Math.floor((storeBottom - clip.y) / 5) * 5;

    const width = (height / 5) * 8;

    const { data } = await session.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: clip.x + (clip.width - width) / 2, y: clip.y, width, height, scale: 800 / height },
    });

    await writeFile(`${screenshots}/store/${filename}`, Buffer.from(data, 'base64'));
  }

  const popup = await app.context.newPage();

  await popup.setViewportSize({ width: 500, height: 590 });
  await popup.goto(`chrome-extension://${app.id}/popup.html`);
  await popup.locator('#enabled:enabled').waitFor();
  await popup.evaluate(() => document.fonts.ready);
  await popup.screenshot({
    path: `${screenshots}/popup-preview.png`,
    animations: 'disabled',
  });
  await copyFile('dist/icons/icon128.png', 'release/store-icon128.png');
  console.log(
    `Saved ${sections.length} README and store screenshots plus a popup preview in ${screenshots}/.`,
  );

} finally {

  await app.close();
}
