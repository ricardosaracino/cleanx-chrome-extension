import { expect, type Page, test } from '@playwright/test';
import { launchCleanX } from '../support/extension.ts';
import { clearPreferences, layoutFixture, setPreferences, useNativeAppearance } from '../support/layout.ts';

async function geometry(page: Page) {
  return page.evaluate(() => {
    const rect = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect().toJSON() as {
        top: number;
        bottom: number;
        left: number;
        right: number;
        width: number;
        height: number;
      };
    const shell = document.querySelector('#rail-shell')!;
    const rail = document.querySelector('#rail-scroll')!;
    return {
      shell: rect('#rail-shell'),
      rail: rect('#rail-scroll'),
      account: rect('#account'),
      nav: rect('nav'),
      primary: rect('[data-cleanx-primary]'),
      content: rect('#timeline-cap'),
      post: rect('[aria-label="Post"]'),
      shellOverflow: shell.scrollHeight - shell.clientHeight,
      railOverflow: rail.scrollHeight - rail.clientHeight,
      pageOverflow: document.documentElement.scrollWidth - innerWidth,
      viewport: { width: innerWidth, height: innerHeight },
    };
  });
}

test('Minimal layout follows the X theme for the page scrollbar and restores native styles', async () => {
  const app = await launchCleanX();
  try {
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html data-theme="dark" style="color-scheme:light;scrollbar-color:red blue;scrollbar-width:thin">
          <body style="height:300vh"></body></html>`,
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/home');
    const root = page.locator('html');
    const thumbColor = () =>
      root.evaluate((el) => getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor);
    await expect(root).toHaveCSS('scrollbar-color', 'auto');
    await expect(root).toHaveCSS('scrollbar-width', 'auto');
    await expect.poll(thumbColor).toBe('rgb(255, 255, 255)');
    const scrollbar = await root.evaluate((el) => ({
      width: getComputedStyle(el, '::-webkit-scrollbar').width,
      inset: getComputedStyle(el, '::-webkit-scrollbar-thumb').borderWidth,
      track: getComputedStyle(el, '::-webkit-scrollbar-track').backgroundColor,
      buttons: getComputedStyle(el, '::-webkit-scrollbar-button').display,
    }));
    expect(scrollbar).toEqual({
      width: '10px',
      inset: '2px',
      track: 'rgba(0, 0, 0, 0)',
      buttons: 'none',
    });
    await root.evaluate((el) => el.setAttribute('data-theme', 'light'));
    await expect.poll(thumbColor).toBe('rgb(0, 0, 0)');
    await setPreferences(app.settings, { minimalLayout: false });
    await expect(root).toHaveCSS('scrollbar-width', 'thin');
    await expect(root).toHaveCSS('scrollbar-color', 'rgb(255, 0, 0) rgb(0, 0, 255)');
  } finally {
    await app.close();
  }
});

test('Minimal layout keeps media replies scrollable without a second scrollbar', async () => {
  const app = await launchCleanX();
  try {
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html data-theme="dark">
          <style>body{height:300vh} .panel{height:120px;overflow-y:auto} article{height:600px}</style>
          <main role="main">
            <div data-testid="swipe-to-dismiss"><img alt="Image"></div>
            <div class="panel" id="replies"><article data-testid="tweet">Reply</article></div>
            <div class="panel" id="other">Other content</div>
          </main>
          <div role="dialog" class="panel" id="composer"><article>Quoted post</article></div>
        </html>`,
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/alice/status/123/photo/1');
    const replies = page.locator('#replies');
    await expect(replies).toHaveCSS('scrollbar-width', 'none');
    await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'auto');
    await expect(page.locator('#other')).toHaveCSS('scrollbar-width', 'auto');
    await expect(page.locator('#composer')).toHaveCSS('scrollbar-width', 'auto');
    await replies.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => replies.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await setPreferences(app.settings, { minimalLayout: false });
    await expect(replies).toHaveCSS('scrollbar-width', 'auto');
    await setPreferences(app.settings, { minimalLayout: true });
    await expect(replies).toHaveCSS('scrollbar-width', 'none');
    await page.getByTestId('swipe-to-dismiss').evaluate((el) => el.remove());
    await page.evaluate(() => history.pushState({}, '', '/alice/status/123'));
    await expect(replies).toHaveCSS('scrollbar-width', 'auto');
  } finally {
    await app.close();
  }
});

for (const layout of ['classic', 'modern']) {
  test(`${layout}: account follows navigation, centers as a group, and remains accessible on short screens`, async () => {
    const app = await launchCleanX();
    try {
      await useNativeAppearance(app.settings);
      const html = await layoutFixture(layout);
      await app.context.route('https://x.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: html }),
      );
      const page = await app.context.newPage();
      await page.setViewportSize({ width: 1920, height: 916 });
      await page.goto('https://x.com/alice');
      const original = await page.locator('#rail-position').innerHTML();
      await setPreferences(app.settings, {
        minimalLayout: true,
        hideGrokDrawer: true,
      });
      await expect
        .poll(
          async () =>
            (await geometry(page)).account.top -
            (await geometry(page)).nav.bottom,
        )
        .toBeLessThanOrEqual(24);
      for (const centerNavigation of [false, true]) {
        await setPreferences(app.settings, { centerNavigation });
        await expect
          .poll(async () => (await geometry(page)).shellOverflow)
          .toBeLessThanOrEqual(1);
        const g = await geometry(page);
        expect(g.railOverflow).toBeLessThanOrEqual(1);
        expect(g.account.bottom).toBeLessThan(916);
        if (centerNavigation) {
          await expect
            .poll(async () => {
              const current = await geometry(page);
              return Math.abs(
                (current.rail.top + current.account.bottom) / 2 - 458,
              );
            })
            .toBeLessThan(24);
        }
      }
      await page.locator('#account').click();
      await expect(
        page.getByRole('menuitem', { name: 'Log out' }),
      ).toBeVisible();
      await page.locator('[aria-label="Post"]').click();
      await expect(
        page.getByRole('textbox', { name: 'Post text' }),
      ).toBeVisible();
      await page
        .locator('#composer')
        .evaluate((dialog: HTMLDialogElement) => dialog.close());
      await page.setViewportSize({ width: 1280, height: 420 });
      await expect
        .poll(async () => (await geometry(page)).railOverflow)
        .toBeGreaterThan(0);
      const short = await geometry(page);
      expect(short.shellOverflow).toBeLessThanOrEqual(1);
      expect(short.account.bottom).toBeLessThanOrEqual(420);
      await page.locator('nav a').last().focus();
      await expect(page.locator('nav a').last()).toBeInViewport();
      await page.locator('#account').focus();
      await expect(page.locator('#account')).toBeInViewport();
      await setPreferences(app.settings, { minimalLayout: false });
      await expect(page.locator('[aria-label="Post"]')).not.toHaveCSS(
        'position',
        'fixed',
      );
      await expect
        .poll(() =>
          page
            .locator('#rail-shell')
            .evaluate((el) => el.scrollHeight - el.clientHeight),
        )
        .toBeLessThanOrEqual(1);
      await setPreferences(app.settings, { enabled: false });
      await expect(page.locator('#cleanx-styles')).toHaveCount(0);
      expect(await page.locator('#rail-position').innerHTML()).toBe(original);
    } finally {
      await app.close();
    }
  });

  test(`${layout}: transparent Post keeps the sidebar and floating shortcut usable`, async () => {
    const app = await launchCleanX();
    try {
      await useNativeAppearance(app.settings);
      const html = await layoutFixture(layout);
      await app.context.route('https://x.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: html }),
      );
      const page = await app.context.newPage();
      await page.goto('https://x.com/home');
      const post = page.locator('#compose-space a');
      const root = page.locator('html');
      await root.evaluate((el) => el.setAttribute('data-theme', 'light'));
      const black = 'rgb(0, 0, 0)';
      const white = 'rgb(255, 255, 255)';
      const nativeColor = 'rgb(15, 20, 25)';
      // A native overlay can pin a generated label to the top of the button.
      await page.addStyleTag({
        content: `
          #compose-space a { position: relative; align-items: flex-start; }
          #compose-space a::after { position: absolute; inset: 0; }
          #compose-space a:is(:hover, :focus)::after { background: white; color: black; }
        `,
      });
      // A white native button exposes white text left behind by the transparent shortcut.
      await post.evaluate((el, color) => {
        el.style.backgroundColor = 'white';
        el.style.color = color;
        el.style.webkitTextFillColor = color;
      }, nativeColor);
      await page.locator('main').first().evaluate((main) => {
        main.insertAdjacentHTML(
          'beforeend',
          '<button data-testid="tweetButtonInline" style="background:blue">Post</button>',
        );
      });
      const toggle = app.settings.getByRole('switch', { name: 'Transparent Post button' });
      await toggle.check();
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(post).toHaveCSS('-webkit-text-fill-color', black, { pseudo: 'after' });
      await expect(post).toHaveCSS('color', nativeColor);
      await expect(post).not.toHaveCSS('position', 'fixed');
      await page.locator('#rail-scroll nav a').last().focus();
      await page.keyboard.press('Tab');
      await expect(post).toBeFocused();
      await expect(post).toHaveCSS('background-color', 'rgb(231, 231, 231)');
      await expect(post).toHaveCSS('color', black, { pseudo: 'after' });
      await root.evaluate((el) => el.setAttribute('data-theme', 'dark'));
      await expect(post).toHaveCSS('background-color', 'rgb(24, 24, 24)');
      await expect(post).toHaveCSS('align-items', 'center');
      await expect(post).toHaveCSS('position', 'static', { pseudo: 'after' });
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)', { pseudo: 'after' });
      await expect(post).toHaveCSS('color', white, { pseudo: 'after' });
      await expect(post).toHaveCSS('outline-color', 'rgb(29, 155, 240)');
      await page.keyboard.press('Tab');
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(page.getByTestId('tweetButtonInline')).toHaveCSS(
        'background-color',
        'rgb(0, 0, 255)',
      );
      await toggle.uncheck();
      await expect(post).toHaveCSS('content', 'none', { pseudo: 'after' });
      await expect(post).toHaveCSS('background-color', white);
      await expect(post).toHaveCSS('color', nativeColor);
      await expect(post).toHaveCSS('-webkit-text-fill-color', nativeColor);

      // The compact navigation can render only the compose icon.
      await toggle.check();
      await post.evaluate((el) => {
        el.innerHTML = '<span style="background:blue"><svg aria-hidden="true"></svg></span>';
      });
      await setPreferences(app.settings, { minimalLayout: true, navigationLabels: 'never' });
      await expect(post).toHaveCSS('position', 'fixed');
      await expect(post.locator('svg')).toBeHidden();
      await expect(post).toHaveAccessibleName('Post');
      await post.hover();
      await expect(post).toHaveCSS('background-color', 'rgb(24, 24, 24)');
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)', { pseudo: 'after' });
      await expect(post).toHaveCSS('position', 'static', { pseudo: 'after' });
      await expect(post).toHaveCSS('text-decoration-line', 'none');
      await expect(post).toHaveCSS('content', '"Post"', { pseudo: 'after' });
      await expect(post).toHaveCSS('color', white, { pseudo: 'after' });
      await expect(post).toHaveCSS('-webkit-text-fill-color', white, { pseudo: 'after' });
      await root.evaluate((el) => el.setAttribute('data-theme', 'light'));
      await expect(post).toHaveCSS('background-color', 'rgb(231, 231, 231)');
      await expect(post).toHaveCSS('-webkit-text-fill-color', black, { pseudo: 'after' });
      await page.mouse.move(0, 0);
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await post.click();
      await expect(page.getByRole('textbox', { name: 'Post text' })).toBeVisible();
      await page.locator('#close-composer').click();
      await app.settings.locator('#hidePostButton').check();
      await expect(post).toBeHidden();
      await app.settings.locator('#hidePostButton').uncheck();
      await expect(post).toBeVisible();
      await expect(post).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await toggle.uncheck();
      await expect(post).toHaveCSS('background-color', white);
      await expect(post).toHaveCSS('color', nativeColor);
      await expect(post.locator('svg')).toBeVisible();
      await expect(post.locator('svg')).toHaveCSS('color', nativeColor);
    } finally {
      await app.close();
    }
  });

  test(`${layout}: width expands real content, centers in the viewport, and floats the native Post action`, async () => {
    const app = await launchCleanX();
    try {
      const html = await layoutFixture(layout);
      await app.context.route('https://x.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: html }),
      );
      const page = await app.context.newPage();
      await page.setViewportSize({ width: 1920, height: 916 });
      await page.goto('https://x.com/alice');
      await setPreferences(app.settings, {
        minimalLayout: true,
        hideGrokDrawer: true,
        timelineWidth: 600,
      });
      for (const width of [600, 775, 1000]) {
        await setPreferences(app.settings, { timelineWidth: width });
        // The default 600px feed can be ready a frame before Grok stops moving Post.
        await expect
          .poll(async () => {
            const { content, post } = await geometry(page);
            return { width: content.width, bottom: post.bottom };
          })
          .toEqual({ width: width - 2, bottom: 892 });
        const g = await geometry(page);
        expect(g.primary.width).toBe(width);
        expect(
          Math.abs((g.primary.left + g.primary.right) / 2 - 960),
        ).toBeLessThanOrEqual(1);
        expect(g.post.right).toBe(1904);
        expect(g.pageOverflow).toBe(0);
        if (layout === 'modern') {
          expect(
            await page
              .locator('#profile-cap')
              .evaluate((el) => el.getBoundingClientRect().width),
          ).toBe(width - 2);
        }
      }
      for (const navigationLabels of ['default', 'always', 'hover', 'never']) {
        await page.setViewportSize({ width: 1280, height: 720 });
        await setPreferences(app.settings, {
          navigationLabels,
          centerNavigation: true,
        });
        await expect
          .poll(async () => (await geometry(page)).pageOverflow)
          .toBe(0);
        await expect
          .poll(async () => {
            const g = await geometry(page);
            return g.primary.left - g.shell.right;
          })
          .toBeGreaterThanOrEqual(16);
        if (navigationLabels === 'hover') {
          await page.locator('#account').hover();
          await expect
            .poll(async () => {
              const g = await geometry(page);
              return g.primary.left - g.shell.right;
            })
            .toBeGreaterThanOrEqual(16);
          await page.mouse.move(1000, 300);
        }
      }
      await page.setViewportSize({ width: 1920, height: 916 });
      await setPreferences(app.settings, { hideGrokDrawer: false });
      await expect(page.locator('#grok-dock')).toBeVisible();
      await expect
        .poll(async () => {
          const post = (await geometry(page)).post;
          const dock = await page.locator('#grok-dock').boundingBox();
          return dock!.y - post.bottom;
        })
        .toBeGreaterThanOrEqual(12);
      await setPreferences(app.settings, { hidePostButton: true });
      await expect(page.locator('[aria-label="Post"]')).toBeHidden();
      await setPreferences(app.settings, {
        hidePostButton: false,
        hideGrokDrawer: true,
      });
      await expect(page.locator('[aria-label="Post"]')).toBeVisible();
      await page.setViewportSize({ width: 800, height: 900 });
      await expect(page.locator('[aria-label="Post"]')).not.toHaveCSS(
        'position',
        'fixed',
      );
      await expect(page.locator('[data-cleanx-primary]')).toHaveCSS(
        'width',
        '600px',
      );
      await expect
        .poll(async () => (await geometry(page)).pageOverflow)
        .toBe(0);
      await page.setViewportSize({ width: 1920, height: 916 });
      await setPreferences(app.settings, { minimalLayout: false });
      await expect(page.locator('[aria-label="Post"]')).not.toHaveCSS(
        'position',
        'fixed',
      );
      await expect(page.locator('#timeline-cap')).toHaveCSS('width', '998px');
      await clearPreferences(app.settings);
      await useNativeAppearance(app.settings);
      await expect(page.locator('#cleanx-styles')).toHaveCount(0);
      await expect(page.locator('#timeline-cap')).toHaveCSS('width', '598px');
    } finally {
      await app.close();
    }
  });
}

test('Grok hiding is limited to collapsed floating launchers across dock variants', async () => {
  const app = await launchCleanX();
  try {
    const html = await layoutFixture('modern');
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: html }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/alice');
    await page.evaluate(() => {
      document
        .querySelector('nav')!
        .insertAdjacentHTML(
          'beforeend',
          '<a href="/i/grok" id="nav-grok">Grok</a>',
        );
      document
        .querySelector('#post')!
        .insertAdjacentHTML(
          'beforeend',
          '<button aria-label="Grok" id="post-grok">Ask Grok</button>',
        );
      document
        .querySelector('#profile')!
        .insertAdjacentHTML(
          'beforeend',
          '<button aria-label="Grok" id="profile-grok">Grok</button>',
        );
      document
        .querySelector('#dock')!
        .insertAdjacentHTML(
          'beforeend',
          '<div data-slot="xds-dock-window" data-closed id="label-dock"><div data-slot="xds-dock-launcher"><button aria-label="Open Grok">Grok</button></div></div><div data-slot="xds-dock-window" data-state="closed" id="icon-dock"><button data-slot="xds-dock-launcher"><svg data-icon="icon-grok"></svg></button></div><div data-slot="xds-dock-window" data-closed id="other-dock"><button data-slot="xds-dock-launcher" aria-label="Messages">Messages</button></div>',
        );
    });
    await setPreferences(app.settings, { hideGrokDrawer: true });
    for (const id of ['grok-dock', 'label-dock', 'icon-dock']) {
      await expect(page.locator(`#${id}`)).toBeHidden();
    }
    for (const id of ['nav-grok', 'post-grok', 'profile-grok', 'other-dock']) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await page.evaluate(() => {
      document.querySelector('#grok-dock')!.removeAttribute('data-closed');
      document.querySelector('#icon-dock')!.setAttribute('data-state', 'open');
      document
        .querySelector('#grok-dock')!
        .insertAdjacentHTML(
          'beforeend',
          '<textarea aria-label="Ask Grok"></textarea>',
        );
    });
    await expect(page.getByRole('textbox', { name: 'Ask Grok' })).toBeVisible();
    await expect(page.locator('#icon-dock')).toBeVisible();
    await setPreferences(app.settings, { 'hideNav.grok': true });
    await expect(page.locator('#nav-grok')).toBeHidden();
    await expect(page.locator('#post-grok')).toBeVisible();
    // A replacement from X's renderer is picked up without reloading the page.
    await page
      .locator('#label-dock')
      .evaluate((el) => el.replaceWith(el.cloneNode(true)));
    await expect(page.locator('#label-dock')).toBeHidden();
    await setPreferences(app.settings, { enabled: false });
    await expect(page.locator('#label-dock')).toBeVisible();
    await expect(page.locator('#nav-grok')).toBeVisible();
  } finally {
    await app.close();
  }
});
