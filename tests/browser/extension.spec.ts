import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectedFontStack, launchCleanX, popupViewport } from '../support/extension.ts';
import {
  clearPreferences,
  expectSavedPreference,
  setPreferences,
  useNativeAppearance,
} from '../support/layout.ts';

for (const layout of ['classic', 'modern']) {
  test(`${layout}: native layout, profile cleanup, dynamic hover cards, and reversal`, async () => {
    const app = await launchCleanX();
    try {
      await app.context.route('https://x.com/**', (route) =>
        readFile(`tests/fixtures/${layout}.html`, 'utf8').then((body) =>
          route.fulfill({ contentType: 'text/html', body }),
        ),
      );
      const page = await app.context.newPage();
      const errors: string[] = [];
      await useNativeAppearance(app.settings);
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('https://x.com/alice');
      await expect(page.locator('#cleanx-styles')).toHaveCount(0);
      const native = await page.locator('#profile').innerHTML();
      await setPreferences(app.settings, {
        hideProfileHandle: true,
        hideBio: true,
        hideLocation: true,
        hideWebsite: true,
        // An older installation may still have this retired preference saved.
        hideBirthdate: true,
        hideMutualFollowers: true,
        hideFollowCount: true,
      });
      await expect(page.locator('#profile').getByText('@alice', { exact: true })).toBeHidden();
      await expect(page.locator('#profile').getByText('Alice', { exact: true })).toBeVisible();
      for (const id of [
        'bio',
        'location',
        'website',
        'mutual',
        'follower-count',
      ]) {
        await expect(page.locator(`#${id}`)).toBeHidden();
      }
      for (const id of [
        'birthdate',
        'joined',
        'post-description',
        'post-link',
      ]) {
        await expect(page.locator(`#${id}`)).toBeVisible();
      }
      await page.evaluate((modern) => {
        const card = document.createElement('div');
        card.id = 'hover';
        card.className = 'hover-card';
        if (modern) {
          card.setAttribute('data-slot', 'xds-hover-card-content');
          card.innerHTML =
            '<div class="whitespace-pre-wrap" dir="auto" id="hover-bio">A hover bio</div><div><svg data-icon="icon-link"></svg><a id="hover-site" href="https://example.org">Website</a></div><a href="/alice/followers_you_follow">Mutuals</a>';
        } else {
          card.setAttribute('data-testid', 'HoverCard');
          card.innerHTML =
            '<div data-testid="UserDescription" id="hover-bio">A hover bio</div><a data-testid="UserUrl" id="hover-site" href="https://example.org">Website</a><a href="/alice/followers_you_follow">Mutuals</a>';
        }
        card.insertAdjacentHTML(
          'beforeend',
          `<div data-testid="UserBirthdate" id="hover-birthdate"><svg data-icon="icon-birthday"></svg>Born January 1</div>
          <a data-testid="UserJoinDate" id="hover-joined" href="/alice/about">Joined May 2022</a>
          <a id="hover-event" href="/events"><svg data-icon="icon-calendar"></svg>Events</a>`,
        );
        document.getElementById('hover-root')!.append(card);
      }, layout === 'modern');
      await expect(page.locator('#hover-bio')).toBeHidden();
      await expect(page.locator('#hover-site')).toBeHidden();
      await expect(page.locator('#hover-birthdate')).toBeVisible();
      const metadata = page.locator('#birthdate').locator('..');
      await app.settings.getByRole('switch', { name: 'Hide date of birth' }).check();
      await expect(page.locator('#birthdate')).toBeHidden();
      await expect(page.locator('#hover-birthdate')).toBeHidden();
      await expect(page.locator('#joined')).toBeVisible();
      await expect(page.locator('#hover-joined')).toBeVisible();
      await app.settings.getByRole('switch', { name: 'Hide date joined' }).check();
      await expect(metadata).toHaveCSS('display', 'none');
      await expect(page.locator('#joined')).toBeHidden();
      await expect(page.locator('#hover-joined')).toBeHidden();
      await expect(page.locator('#hover-event')).toBeVisible();
      await app.settings.getByRole('switch', { name: 'Hide date of birth' }).uncheck();
      await expect(page.locator('#birthdate')).toBeVisible();
      await expect(page.locator('#joined')).toBeHidden();
      await setPreferences(app.settings, { enabled: false });
      await expect(page.locator('#bio')).toBeVisible();
      await expect(page.locator('#hover-bio')).toBeVisible();
      await expect(page.locator('#hover-joined')).toBeVisible();
      await expect(page.locator('#profile')).toHaveJSProperty(
        'innerHTML',
        native,
      );
      await expect(page.locator('#cleanx-styles')).toHaveCount(0);
      expect(errors).toEqual([]);
    } finally {
      await app.close();
    }
  });

  test(`${layout}: navigation, overflow menu, count controls, and other-extension compatibility`, async () => {
    const app = await launchCleanX();
    try {
      await app.context.route('https://x.com/**', async (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: await readFile(`tests/fixtures/${layout}.html`, 'utf8'),
        }),
      );
      const page = await app.context.newPage();
      await page.goto('https://x.com/home');
      await page.addStyleTag({
        content: 'nav a[href="/jobs"]{display:none!important}',
      });
      await setPreferences(app.settings, {
        'hideNav.calls': true,
        'hideNav.messages': true,
        'hideNav.creatorStudio': true,
        'hideNav.jobs': true,
        hideReplyCount: true,
        hideRepostCount: true,
        hideLikeCount: true,
        hideViewCount: true,
        hidePromoted: true,
        hideSuggestions: true,
        hideUnreadBadge: true,
        hidePostButton: true,
        hideGrokDrawer: true,
      });
      for (const id of ['calls', 'studio', 'views', 'ad', 'suggestion']) {
        await expect(page.locator(`#${id}`)).toBeHidden();
      }
      // A rail shortcut can point at a different URL than its final destination.
      await setPreferences(app.settings, { navigationLabels: 'never' });
      await page.locator('#studio').evaluate((item) => {
        item.outerHTML = `
          <a id="studio" href="/i/jf/creators" aria-label="Creator Studio">
            <svg data-icon="icon-rocket"></svg>
          </a>
          <a id="external-studio" href="https://example.org/studio">Creator Studio</a>`;
      });
      await expect(page.locator('#studio')).toBeHidden();
      await expect(page.locator('#external-studio')).toBeVisible();
      const chat = page.locator('nav a[href="/messages"], nav a[href="/i/chat"]');
      await expect(chat).toBeHidden();
      await expect(page.locator('#post')).toBeVisible();
      await expect(
        page.locator('#post [role=group] button').first(),
      ).toBeVisible();
      for (const span of await page
        .locator('#post [role=group] button span')
        .all()) {
        await expect(span).toBeHidden();
      }
      await page.evaluate(() => {
        document
          .querySelector('nav')!
          .insertAdjacentHTML(
            'beforeend',
            '<button aria-label="More" aria-haspopup="menu" aria-expanded="true">More</button>',
          );
        const menu = document.createElement('div');
        menu.setAttribute('role', 'menu');
        menu.innerHTML =
          '<button role="menuitem">Creator Studio</button><button role="menuitem">Calls</button><button role="menuitem">Settings</button>';
        document.body.append(menu);
      });
      await expect(
        page.getByRole('menuitem', {
          name: 'Calls',
          includeHidden: true,
        }),
      ).toBeHidden();
      const studioItem = page.getByRole('menuitem', { name: 'Creator Studio', includeHidden: true });
      await expect(studioItem).toBeHidden();
      const studioToggle = app.settings.getByRole('button', { name: 'Creator Studio' });
      await expect(studioToggle).toHaveAttribute('aria-pressed', 'false');
      await studioToggle.click();
      await expectSavedPreference(app.settings, 'hideNav.creatorStudio', false);
      await expect(page.locator('#studio')).toBeVisible();
      await expect(studioItem).toBeVisible();
      await expect(page.locator('#calls')).toBeHidden();
      await expect(
        page.getByRole('menuitem', { name: 'Settings' }),
      ).toBeVisible();
      // A second stylesheet arriving later must remain effective when CleanX is reset.
      await page.addStyleTag({ content: '#calls{display:none!important}' });
      await clearPreferences(app.settings);
      await expect(chat).toBeVisible();
      await expect(page.locator('#calls')).toBeHidden();
      await expect(page.locator('nav a[href="/jobs"]')).toBeHidden();
      await expect(page.locator('#views')).toBeVisible();
    } finally {
      await app.close();
    }
  });

  test(`${layout}: Following respects manual switches and starts again on a new Home visit`, async () => {
    const app = await launchCleanX();
    try {
      await app.context.route('https://x.com/**', async (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: await readFile(`tests/fixtures/${layout}.html`, 'utf8'),
        }),
      );
      const page = await app.context.newPage();
      await page.goto('https://x.com/home');
      const timeline = app.settings.getByRole('group', { name: 'Default timeline' });
      const forYou = timeline.getByRole('radio', { name: 'For You' });
      await expect(forYou).toBeChecked();
      await timeline.getByRole('radio', { name: 'Following' }).check();
      await expectSavedPreference(app.settings, 'followingDefault', true);
      await expect(
        page.getByRole('tab', { name: 'Following' }),
      ).toHaveAttribute('aria-selected', 'true');
      await page.getByRole('tab', { name: 'For you' }).click();
      await page.evaluate(() =>
        document.body.append(document.createElement('div')),
      );
      await expect(page.getByRole('tab', { name: 'For you' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await page.evaluate(() => history.pushState({}, '', '/alice'));
      await setPreferences(app.settings, { hideTimelineTabs: true });
      await expect(page.getByRole('tablist')).toBeVisible();
      await page.evaluate(() => history.pushState({}, '', '/home'));
      await expect(page.locator('[role=tablist]')).toBeHidden();
      await expect(
        page.locator('[role=tab]').filter({ hasText: 'Following' }),
      ).toHaveAttribute('aria-selected', 'true');
      await forYou.check();
      await expectSavedPreference(app.settings, 'followingDefault', false);
      await expect(
        page.locator('[role=tab]').filter({ hasText: 'For you' }),
      ).toHaveAttribute('aria-selected', 'true');
    } finally {
      await app.close();
    }
  });

  test(`${layout}: width, layout, font, title, labels, and reset`, async () => {
    const app = await launchCleanX();
    try {
      await app.context.route('https://x.com/**', async (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: await readFile(`tests/fixtures/${layout}.html`, 'utf8'),
        }),
      );
      const page = await app.context.newPage();
      await page.goto('https://x.com/home');
      await setPreferences(app.settings, {
        timelineWidth: 725,
        minimalLayout: true,
        openSans: true,
        hideTitleNotifications: true,
        navigationLabels: 'never',
        hideTimelineBorders: true,
        hidePostBorders: true,
        hideSearch: true,
      });
      await expect(page.locator('[data-cleanx-primary]')).toHaveCSS(
        'width',
        '725px',
      );
      await expect(page.locator('form[role=search]')).toBeHidden();
      await expect(
        page.locator('[data-cleanx-nav-label]').first(),
      ).toBeHidden();
      await expect(page).toHaveTitle('Alice / X');
      await expect(page.locator('#bio')).toHaveCSS('font-family', expectedFontStack);
      const loadedStyles = await page.evaluate(async () => {
        const normal = await document.fonts.load('16px "Open Sans"');
        const italic = await document.fonts.load('italic 16px "Open Sans"');
        return [...new Set([...normal, ...italic].map((face) => face.style))];
      });
      expect(loadedStyles).toEqual(['normal', 'italic']);
      await page.evaluate(() => {
        document.title = '(8) Notifications / X';
      });
      await expect(page).toHaveTitle('Notifications / X');
      await page.setViewportSize({ width: 800, height: 900 });
      await expect(page.locator('[data-cleanx-primary]')).toHaveCSS(
        'width',
        '600px',
      );
      await clearPreferences(app.settings);
      await expect(page).toHaveTitle('(8) Notifications / X');
      await expect(page.locator('#bio')).toHaveCSS('font-family', expectedFontStack);
      await useNativeAppearance(app.settings);
      await expect(page.locator('#bio')).not.toHaveCSS('font-family', expectedFontStack);
      await expect(page.locator('[data-cleanx-primary]')).toHaveCount(0);
      await expect(page.locator('#cleanx-styles')).toHaveCount(0);
    } finally {
      await app.close();
    }
  });
}

test('For You works with both appearance defaults off and waits for Home tabs', async () => {
  const app = await launchCleanX();
  try {
    await useNativeAppearance(app.settings);
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<main data-testid="primaryColumn"></main>',
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/home');
    await page.evaluate(() => {
      document.querySelector('main')!.innerHTML =
        '<div role="tablist"><button role="tab" aria-selected="false">For you</button><button role="tab" aria-selected="true">Following</button></div>';
      const tabs = document.querySelectorAll('[role="tab"]');
      for (const tab of tabs) {
        tab.addEventListener('click', () => {
          for (const item of tabs) {
            item.setAttribute('aria-selected', String(item === tab));
          }
        });
      }
    });
    const forYou = page.getByRole('tab', { name: 'For you' });
    await expect(forYou).toHaveAttribute('aria-selected', 'true');
    const following = page.getByRole('tab', { name: 'Following' });
    await following.click();
    await app.settings.locator('#showDetails').check();
    await expect(following).toHaveAttribute('aria-selected', 'true');
    await app.settings.getByRole('radio', { name: 'Following' }).check();
    await expectSavedPreference(app.settings, 'followingDefault', true);
    await app.settings.getByRole('radio', { name: 'For You' }).check();
    await expect(forYou).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cleanx-styles')).toHaveCount(0);
  } finally {
    await app.close();
  }
});

test('Close popup keeps CleanX enabled and saves the last change', async () => {
  const app = await launchCleanX();
  try {
    await app.settings.bringToFront();
    await app.settings.evaluate(() => chrome.action.openPopup());
    await app.settings.waitForFunction(() =>
      chrome.extension.getViews({ type: 'popup' })[0]?.document.querySelector('#showDetails:enabled'),
    );
    await expect.poll(() =>
      app.settings.evaluate(() => chrome.extension.getViews({ type: 'popup' })[0]?.innerWidth),
    ).toBe(popupViewport.width);
    await app.settings.evaluate(() => {
      const popup = chrome.extension.getViews({ type: 'popup' })[0]!.document;
      popup.getElementById('showDetails')!.click();
      popup.getElementById('close-popup')!.click();
    });
    await app.settings.waitForFunction(() => chrome.extension.getViews({ type: 'popup' }).length === 0);
    await expect(
      app.settings.getByRole('switch', { name: 'Enable customizations', exact: true }),
    ).toBeChecked();
    await expectSavedPreference(app.settings, 'showDetails', true);
  } finally {
    await app.close();
  }
});

test('Show descriptions keeps the first two switches and shortcut buttons compact', async () => {
  const app = await launchCleanX();
  try {
    const popup = await app.context.newPage();
    await popup.setViewportSize(popupViewport);
    await popup.goto(`chrome-extension://${app.id}/popup.html`);
    const details = popup.getByRole('switch', { name: 'Show descriptions' });
    const instruction = 'Select the shortcuts to show in the sidebar and More menu.';
    await expect(details).not.toBeChecked();
    await expect(popup.getByRole('group', { name: 'Default profile tab' })).toBeInViewport({
      ratio: 1,
    });
    for (const show of [false, true]) {
      await details.setChecked(show);
      for (const surface of [popup, app.settings]) {
        await expect(surface.locator('#showDetails')).toBeChecked({ checked: show });
        await expect(surface.locator('#minimalLayout-help')).toBeVisible({ visible: show });
        const cardLayout = await surface.locator('.master-card, .card').evaluateAll((cards) =>
          cards.map((card) => {
            const { left, right, width } = card.getBoundingClientRect();
            return { width, centered: left === document.body.clientWidth - right };
          }),
        );
        expect(cardLayout).toEqual(
          Array(6).fill({ width: surface === popup ? 482 : 572, centered: true }),
        );
        await expect(surface.getByText('A cleaner X experience', { exact: true })).toBeVisible();
        await expect(surface.locator('.master-card')).toHaveText(
          'Enable customizations Show descriptions',
        );
        await expect(surface.getByRole('switch').first()).toHaveAccessibleName('Enable customizations');
        for (const [selector, size, weight] of [
          ['.setting-label, .width-heading label, .nav-heading, .choice-group legend', '17px', '500'],
          ['.section-header', '20px', '700'],
        ] as const) {
          const styles = await surface.locator(selector).evaluateAll((items) =>
            items.map((item) => {
              const { fontFamily, fontSize, fontWeight } = getComputedStyle(item);
              return { fontFamily, fontSize, fontWeight };
            }),
          );
          expect([...new Set(styles.map((style) => style.fontFamily))]).toEqual([expectedFontStack]);
          expect([...new Set(styles.map((style) => style.fontSize))]).toEqual([size]);
          expect([...new Set(styles.map((style) => style.fontWeight))]).toEqual([weight]);
        }
        await expect(surface.getByText(instruction, { exact: true })).toBeVisible({ visible: show });
        await expect(
          surface.getByRole('switch', { name: 'Use Open Sans font', exact: true }),
        ).toHaveAccessibleDescription(show ? 'Use Open Sans font for text on X.' : '');
        for (const [key, metric] of [
          ['View', 'views'],
          ['Reply', 'replies'],
          ['Repost', 'reposts'],
          ['Like', 'likes'],
          ['Bookmark', 'bookmarks'],
        ]) {
          await expect(surface.locator(`#hide${key}Count`)).toHaveAccessibleDescription(
            show ? `Hide the number of ${metric} on each post.` : '',
          );
        }
        const shortcuts = surface.getByRole('group', { name: 'Show navigation items' });
        await expect(shortcuts).toHaveAccessibleDescription(show ? instruction : '');
        await expect(shortcuts.getByRole('button')).toHaveText([
          'Home', 'Explore', 'Notifications', 'Chat', 'Calls', 'Grok',
          'Subscription', 'History', 'Creator Studio', 'Articles', 'Profile',
        ]);
        await expect(shortcuts.getByRole('button', { pressed: true })).toHaveCount(11);
        expect(
          await shortcuts.evaluate((grid) => {
            const style = getComputedStyle(grid);
            return [
              style.gridTemplateColumns.split(' ').length,
              style.gridTemplateRows.split(' ').length,
            ];
          }),
        ).toEqual([6, 2]);
        await expect(surface.locator('.master-card small, .nav-toggle small')).toHaveCount(0);
        await expect(
          surface.locator('.master-card input[aria-describedby], .nav-toggle[aria-describedby]'),
        ).toHaveCount(0);
      }
    }
    await expectSavedPreference(app.settings, 'showDetails', true);
    await app.settings.reload();
    await expect(app.settings.locator('#minimalLayout-help')).toBeVisible();
    await app.settings.locator('#showDetails').uncheck();
    await expect(popup.locator('#minimalLayout-help')).toBeHidden();
    await expect(popup.getByText(instruction, { exact: true })).toBeHidden();
  } finally {
    await app.close();
  }
});

test('Profiles groups related switches and gives each row room in both settings views', async () => {
  const app = await launchCleanX();
  try {
    const popup = await app.context.newPage();
    await popup.setViewportSize(popupViewport);
    await popup.goto(`chrome-extension://${app.id}/popup.html`);
    for (const surface of [popup, app.settings]) {
      const profiles = surface.getByRole('region', { name: 'Profiles', exact: true });
      for (const [name, ids] of [
        [
          'Account details',
          [
            'hideVerificationBanner',
            'hideProfileName',
            'hideProfileHandle',
            'hideProfileHeaderCount',
            'hideProfileSearch',
            'hideParodyLabel',
            'hideBio',
            'hideProfessionalCategory',
            'hideLocation',
            'hideWebsite',
          ],
        ],
        ['Dates', ['hideProfileBirthdate', 'hideProfileJoinDate']],
        [
          'Connections',
          ['hideFollowCount', 'hideAffiliates', 'hideMutualFollowers', 'hideProfileCommunities'],
        ],
      ] as const) {
        const controls = profiles.getByRole('group', { name }).getByRole('switch');
        await expect(controls).toHaveCount(ids.length);
        expect(await controls.evaluateAll((items) => items.map((item) => item.id))).toEqual(ids);
      }
      const heights = await profiles.locator('.setting-row').evaluateAll((rows) =>
        rows.map((row) => row.getBoundingClientRect().height),
      );
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(48);
      expect(Math.max(...heights)).toBeLessThanOrEqual(56);
    }
  } finally {
    await app.close();
  }
});

test('hiding Search or Post preserves its independent transparency setting', async () => {
  const app = await launchCleanX();
  try {
    const popup = await app.context.newPage();
    await popup.goto(`chrome-extension://${app.id}/popup.html`);
    for (const [hide, transparent] of [
      ['hideSearch', 'transparentSearch'],
      ['hidePostButton', 'transparentPostButton'],
    ] as const) {
      const option = app.settings.locator(`#${transparent}`);
      const control = popup.locator(`#${transparent}`);
      await expect(control).not.toBeChecked();
      await control.check();
      await expectSavedPreference(app.settings, transparent, true);
      await expect(option).toBeChecked();
      await app.settings.locator(`#${hide}`).check();
      await expect(control).toBeDisabled();
      await popup.reload();
      await expect(control).toBeDisabled();
      await expect(control).toBeChecked();
      await popup.locator(`#${hide}`).uncheck();
      await expect(option).toBeEnabled();
      await expect(option).toBeChecked();
    }
  } finally {
    await app.close();
  }
});

test('settings UI is accessible, persistent, and has no excluded features', async () => {
  const app = await launchCleanX();
  try {
    await expect(
      app.settings.getByRole('heading', {
        name: 'Profiles',
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      app.settings.getByText(
        /Zen Writer|Photos tab|Inter font|Custom CSS|Typefully|Hide all counts|Engagement counts|Unstick the header/,
      ),
    ).toHaveCount(0);
    const distractions = app.settings.getByRole('region', {
      name: 'Posts',
      exact: true,
    });
    await expect(distractions.locator('.setting-label')).toHaveText([
      'Hide view counts',
      'Hide reply counts',
      'Hide repost counts',
      'Hide like counts',
      'Hide bookmark counts',
      'Hide promoted posts',
      'Hide Boost button',
    ]);
    const general = app.settings.getByRole('region', {
      name: 'Interface',
      exact: true,
    });
    await expect(general.getByRole('heading', { level: 2 })).toHaveText(
      'Interface',
    );
    await expect(general.locator('.setting-label')).toHaveText([
      'Hide unread badges',
      'Hide Trends',
      'Hide follow suggestions',
      'Hide home timeline tabs',
      'Hide timeline borders',
      'Hide post borders',
      'Hide Grok button',
      'Hide Grok summaries',
      'Hide search bar',
      'Transparent search bar',
      'Hide post button',
      'Transparent Post button',
      'Hide tab notifications',
    ]);
    await expect(app.settings.locator('details, #all-engagement')).toHaveCount(
      0,
    );
    await setPreferences(app.settings, {
      hideStickyHeader: true,
      hideBirthdate: true,
    });
    await expect(app.settings.locator('#master-description')).toHaveCount(0);
    expect(
      await app.settings.locator('#sections .switch:checked').evaluateAll((inputs) =>
        inputs.map((input) => input.id),
      ),
    ).toEqual(['minimalLayout', 'openSans']);
    const slider = app.settings.getByRole('slider', { name: 'Timeline width' });
    await expect(slider).toHaveAttribute('min', '600');
    await expect(slider).toHaveAttribute('max', '1000');
    await expect(slider).toHaveAttribute('step', '25');
    await expect(app.settings.locator('#width-help')).toHaveText(
      '600 px1000 px',
    );
    await expect(slider).toHaveValue('600');
    await expect(app.settings.locator('#width-value')).toHaveText('600px');
    await setPreferences(app.settings, { timelineWidth: 950 });
    await expect(slider).toHaveValue('950');
    await expect(app.settings.locator('#width-value')).toHaveText('950px');
    await slider.press('Home');
    for (let width = 600; width <= 1000; width += 25) {
      if (width !== 600) {
        await slider.press('ArrowRight');
      }
      await expect(slider).toHaveValue(String(width));
      await expect(app.settings.locator('#width-value')).toHaveText(
        `${width}px`,
      );
      await expectSavedPreference(app.settings, 'timelineWidth', width);
    }
    const profile = app.settings.getByRole('region', {
      name: 'Profiles',
      exact: true,
    });
    await expect(profile.locator('.card')).toHaveCount(1);
    await expect(
      profile.getByRole('switch', {
        name: 'Hide followers & following counts',
        exact: true,
      }),
    ).toBeVisible();
    await app.settings
      .getByRole('switch', { name: 'Hide reply counts', exact: true })
      .check();
    await app.settings
      .getByRole('switch', { name: 'Hide Grok summaries', exact: true })
      .check();
    for (const name of [
      'Hide view counts',
      'Hide repost counts',
      'Hide like counts',
      'Hide bookmark counts',
      'Hide Boost button',
      'Hide followers & following counts',
    ]) {
      await expect(
        app.settings.getByRole('switch', { name, exact: true }),
      ).not.toBeChecked();
    }
    await app.settings
      .getByRole('switch', { name: 'Hide bookmark counts', exact: true })
      .check();
    await app.settings
      .getByRole('switch', { name: 'Hide bio', exact: true })
      .check();
    await app.settings
      .getByRole('button', { name: 'Calls', exact: true })
      .click();
    await expectSavedPreference(app.settings, 'hideNav.calls', true);
    await app.settings.reload();
    await expect(slider).toHaveValue('1000');
    await expect(
      app.settings.getByRole('switch', { name: 'Hide reply counts', exact: true }),
    ).toBeChecked();
    await expect(
      app.settings.getByRole('switch', {
        name: 'Hide bookmark counts',
        exact: true,
      }),
    ).toBeChecked();
    await expect(
      app.settings.getByRole('switch', {
        name: 'Hide Grok summaries',
        exact: true,
      }),
    ).toBeChecked();
    await expect(
      app.settings.getByRole('switch', { name: 'Hide bio', exact: true }),
    ).toBeChecked();
    await expect(
      app.settings.getByRole('button', { name: 'Calls', exact: true }),
    ).toHaveAttribute('aria-pressed', 'false');
    const popup = await app.context.newPage();
    await popup.setViewportSize(popupViewport);
    await popup.goto(`chrome-extension://${app.id}/popup.html`);
    await expect(popup.locator('body')).toHaveCSS('width', '550px');
    await expect(popup.locator('body')).toHaveCSS('max-height', '590px');
    const bookmark = popup.getByRole('switch', {
      name: 'Hide bookmark counts',
      exact: true,
    });
    await expect(bookmark).toBeChecked();
    const boost = popup.getByRole('switch', {
      name: 'Hide Boost button',
      exact: true,
    });
    await boost.check();
    await expect(
      app.settings.getByRole('switch', { name: 'Hide Boost button', exact: true }),
    ).toBeChecked();
    await expect(
      popup.locator(
        '.setting-row:has(#hideLikeCount) + .setting-row .setting-label',
      ),
    ).toHaveText('Hide bookmark counts');
    await bookmark.uncheck();
    await expect(
      app.settings.getByRole('switch', {
        name: 'Hide bookmark counts',
        exact: true,
      }),
    ).not.toBeChecked();
    await app.settings
      .getByRole('switch', { name: 'Hide bookmark counts', exact: true })
      .check();
    await expect(bookmark).toBeChecked();
    const popupSlider = popup.getByRole('slider', { name: 'Timeline width' });
    await expect(popupSlider).toHaveValue('1000');
    await popupSlider.press('ArrowLeft');
    await expect(app.settings.locator('#width-value')).toHaveText('975px');
    await expect(popup.locator('.width-control button')).toHaveCount(0);
    await popupSlider.press('Home');
    await expect(app.settings.locator('#width-value')).toHaveText('600px');
    await expect(slider).toHaveValue('600');
    await expect(popupSlider).toHaveValue('600');
    await expect(
      popup.getByRole('switch', {
        name: 'Hide Grok summaries',
        exact: true,
      }),
    ).toBeChecked();
    await expect(
      popup.getByRole('switch', { name: 'Hide bio', exact: true }),
    ).toBeChecked();
    await popup.getByRole('switch', { name: 'Hide location', exact: true }).check();
    await expect(
      app.settings.getByRole('switch', { name: 'Hide location', exact: true }),
    ).toBeChecked();
    for (const [surface, width] of [
      [app.settings, 320],
      [popup, popupViewport.width],
    ] as const) {
      await surface.setViewportSize({ width, height: popupViewport.height });
      await expect(surface.getByRole('heading', { level: 1 })).toHaveText('CleanX');
      await expect(surface.getByRole('button', { name: 'Close popup' })).toHaveCount(
        surface === popup ? 1 : 0,
      );
      await expect(
        surface.locator('.status-dot, .welcome, .nav-help, .setting-description'),
      ).toHaveCount(0);
      await expect(
        surface.locator('header img, header button:not(#close-popup), #save-status, #reset'),
      ).toHaveCount(0);
      await expect(surface.getByRole('heading', { level: 2 })).toHaveText([
        'General / Timeline',
        'Navigation',
        'Interface',
        'Posts',
        'Profiles',
      ]);
      await expect(
        surface.locator('h2 svg, .new-badge, .section-note, .new-dot'),
      ).toHaveCount(0);
      await expect(surface.locator('.profile-details p')).toHaveCount(0);
      const shortcutRows = await surface.locator('.nav-toggle').evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().top),
      );
      const rowSizes = [...new Set(shortcutRows)].map((top) =>
        shortcutRows.filter((row) => row === top).length,
      );
      expect(rowSizes).toEqual(width === 320 ? [4, 4, 3] : [6, 5]);
      for (const name of [
        'Minimal layout',
        'Hide Trends',
        'Hide X logo',
        'Hide account',
        'Hide More menu',
        'Use Open Sans font',
        'Hide Grok summaries',
        'Hide verification banner',
        'Hide followers & following counts',
      ]) {
        await expect(
          surface.getByRole('switch', { name, exact: true }),
        ).toHaveAccessibleDescription('');
      }
      for (const [name, selected] of [['Home', true], ['Calls', false]] as const) {
        const button = surface.getByRole('button', { name, exact: true });
        const glyph = button.locator('.nav-glyph');
        const color = selected ? 'rgb(29, 155, 240)' : 'rgb(179, 179, 179)';
        await expect(button).toHaveAttribute('aria-pressed', String(selected));
        await expect(button.locator('.nav-label')).toHaveCSS('color', color);
        await expect(glyph.locator('svg')).toHaveCSS('stroke', color);
        await expect(glyph).toHaveCSS('background-color', 'rgb(38, 38, 38)');
        if (selected) {
          await expect(glyph).toHaveCSS('border-color', color);
        }
        const slashed = await glyph.evaluate(
          (el) => getComputedStyle(el, '::after').content !== 'none',
        );
        expect(slashed).toBe(!selected);
      }
      expect(
        await surface.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await app.settings.setViewportSize({ width: 1280, height: 800 });
    const audit = await new AxeBuilder({ page: app.settings })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(audit.violations).toEqual([]);
    await popup.screenshot({ path: 'test-results/popup.png' });
    await clearPreferences(app.settings);
    await expect(
      popup.getByRole('button', { name: 'Calls' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(bookmark).not.toBeChecked();
    await expect(boost).not.toBeChecked();
    await expect(
      app.settings.getByRole('switch', {
        name: 'Hide bookmark counts',
        exact: true,
      }),
    ).not.toBeChecked();
    expect(
      await app.settings.evaluate(() =>
        chrome.storage.local.get('cleanx.hideBookmarkCount'),
      ),
    ).toEqual({});
  } finally {
    await app.close();
  }
});

test('virtualized ads collapse while ordinary video tracking wrappers remain visible', async () => {
  const app = await launchCleanX();
  try {
    const html = await readFile('tests/fixtures/modern.html', 'utf8');
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: html }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/home');
    await page.evaluate(() => {
      document
        .querySelector('main')!
        .insertAdjacentHTML(
          'beforeend',
          '<ol><li data-index="1" id="virtual-ad"><article><div><a href="https://example.org">Advertiser</a><button data-slot="xds-menu-trigger">Ad menu</button></div><p>Promoted content</p></article></li><li data-index="2" id="ordinary-video"><article><p>Ordinary post</p><div data-testid="placementTracking"><video aria-label="An ordinary video"></video></div></article></li></ol><div data-slot="xds-dock-window" data-closed id="grok-window"><button data-slot="xds-dock-launcher"><svg data-icon="icon-logo-grok"></svg>Grok</button></div>',
        );
    });
    await setPreferences(app.settings, {
      hidePromoted: true,
      hideGrokDrawer: true,
    });
    await expect(page.locator('#virtual-ad')).toHaveCSS('height', '1px');
    await expect(page.locator('#virtual-ad')).toBeHidden();
    await expect(page.locator('#ordinary-video')).toBeVisible();
    await expect(page.locator('#grok-window')).toBeHidden();
    await page.evaluate(() => {
      document.querySelector('#grok-window')!.removeAttribute('data-closed');
      document
        .querySelector('#grok-window')!
        .setAttribute('data-state', 'open');
    });
    await expect(page.locator('#grok-window')).toBeVisible();
    await setPreferences(app.settings, { hidePromoted: false });
    await expect(page.locator('#virtual-ad')).toBeVisible();
  } finally {
    await app.close();
  }
});

test('minimal layout includes Search and restores native chat and settings layouts', async () => {
  const app = await launchCleanX();
  try {
    await app.context.route('https://x.com/**', async (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: await readFile('tests/fixtures/modern.html', 'utf8'),
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/home');
    await setPreferences(app.settings, {
      minimalLayout: true,
      timelineWidth: 800,
    });
    await expect(page.locator('[data-cleanx-layout]')).toHaveCount(1);
    for (const path of ['/i/chat', '/settings/display']) {
      await page.evaluate(
        (pathname) => history.pushState({}, '', pathname),
        path,
      );
      await expect(page.locator('[data-cleanx-layout]')).toHaveCount(0);
      await expect(page.locator('[data-cleanx-primary]')).toHaveCount(0);
      await expect(page.locator('[data-cleanx-sidebar]')).toHaveCount(0);
      await expect(
        page.locator('[data-cleanx-nav-fixed], [data-cleanx-compose]'),
      ).toHaveCount(0);
    }
    await page.evaluate(() => history.pushState({}, '', '/search'));
    await expect(page.locator('[data-cleanx-layout]')).toHaveCount(1);
    await expect(page.locator('[data-cleanx-primary]')).toHaveCount(1);
    await expect(page.locator('[data-cleanx-sidebar]')).toHaveCSS(
      'display',
      'none',
    );
    await expect(page.locator('[data-cleanx-compose]')).toHaveCSS(
      'position',
      'fixed',
    );
  } finally {
    await app.close();
  }
});

test('generic profile popovers are recognized without modifying editing dialogs', async () => {
  const app = await launchCleanX();
  try {
    await app.context.route('https://x.com/**', async (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: await readFile('tests/fixtures/modern.html', 'utf8'),
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/home');
    await setPreferences(app.settings, { hideBio: true, hideWebsite: true });
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div data-slot="xds-popover-surface" id="generic-card"><div class="x-avatar">Avatar</div><div dir="auto" class="whitespace-pre-wrap">Generic hover bio</div><a href="/alice/following">Following</a></div><div role="dialog" id="editor"><form><div class="x-avatar">Avatar</div><div dir="auto" class="whitespace-pre-wrap">Edit your profile</div><label>Bio <textarea>My bio</textarea></label><a href="/alice/following">Following</a></form></div>',
      );
    });
    await expect(
      page.locator('#generic-card .whitespace-pre-wrap'),
    ).toBeHidden();
    await expect(page.locator('#editor .whitespace-pre-wrap')).toBeVisible();
    await expect(page.locator('#editor textarea')).toHaveValue('My bio');
    // Home page content that merely resembles a full profile must stay visible.
    await expect(page.locator('#bio')).toBeVisible();
  } finally {
    await app.close();
  }
});
