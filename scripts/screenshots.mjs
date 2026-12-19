import { copyFile, mkdir, writeFile } from 'node:fs/promises';

import { launchCleanX, popupViewport } from '../tests/support/extension.ts';

const screenshots = 'assets/screenshots';

const app = await launchCleanX();

try {

  await mkdir(`${screenshots}/store`, { recursive: true });
  await mkdir('release', { recursive: true });

  const page = app.settings;

  // Leave enough horizontal space for an 8:5 crop around the taller Interface card.
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() =>
    chrome.storage.local.set({
      'cleanx.minimalLayout': true,
      'cleanx.timelineWidth': 750,
      'cleanx.hideViewCount': true,
      'cleanx.hideLikeCount': true,
      'cleanx.hideNav.calls': true,
      'cleanx.hideNav.articles': true,
      'cleanx.hideBio': true,
      'cleanx.hideProfileBirthdate': true,
      'cleanx.hideProfileJoinDate': true,
      'cleanx.hideMutualFollowers': true,
      'cleanx.hideFollowCount': true,
      'cleanx.hideGrokSummaries': true,
      'cleanx.openSans': true,
    }),
  );
  await page.locator('#hideViewCount:checked').waitFor();
  await page.evaluate(() => document.fonts.ready);

  const sections = await page.locator('.settings-section').all();

  const session = await app.context.newCDPSession(page);

  for (const [index, section] of sections.entries()) {
    const id = (await section.locator('h2').getAttribute('id')).replace('heading-', '');

    const name = id === 'distractions' ? 'counts' : id;

    const filename = `${String(index + 1).padStart(2, '0')}-${name}.png`;

    // Demonstrate the optional explanations on the post controls. Measure after the layout changes.
    const details = id === 'distractions';

    await page.locator('#showDetails').setChecked(details);
    await page.locator('#hideViewCount-help').waitFor({ state: details ? 'visible' : 'hidden' });

    const { clip, storeBottom } = await section.evaluate((element) => {

      const first = element.previousElementSibling ? element : document.querySelector('header');

      const last = element.nextElementSibling ? element : document.querySelector('footer');

      const { x, width, top } = first.getBoundingClientRect();

      const { bottom } = last.getBoundingClientRect();

      const margin = 12;

      const y = Math.floor(top + window.scrollY) - margin;

      return {
        clip: {
          x: x - margin,
          y,
          width: width + 2 * margin,
          height: Math.ceil(bottom + window.scrollY) + margin - y,
        },
        // Keep the version footer in the README only.
        storeBottom: element.getBoundingClientRect().bottom + window.scrollY + margin,
      };
    });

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

  await popup.setViewportSize(popupViewport);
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
