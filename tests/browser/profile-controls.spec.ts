import { expect, test } from '@playwright/test';
import { launchCleanX } from '../support/extension.ts';
import {
  clearPreferences,
  createLayoutPage,
  expectSavedPreference,
  setPreferences,
  useNativeAppearance,
} from '../support/layout.ts';

const details = `
  <span data-slot="xds-avatar" role="img" aria-label="Alice">A</span>
  <p class="keep-name">Alice</p><button class="keep-follow" data-testid="42-unfollow">Following</button>
  <div class="bio-row" style="padding:12px">
    <div><div data-testid="UserDescription" class="field-bio">A bio <a class="bio-link" href="/other/following">Profile link</a> <a class="keep-bio-affiliates" href="/AndroidDev/affiliates">Affiliates in a bio</a></div></div>
    <div class="translation-row" style="padding:10px"><button class="translate">Show translation</button><div data-testid="UserDescriptionTranslation" class="translated">Not followed by anyone you’re following <a class="keep-translated-affiliates" href="/AndroidDev/affiliates">Affiliates in a translation</a></div></div>
    <div><div data-profile-bio><span class="keep-empty-bio">Not followed by anyone you’re following</span></div></div>
  </div>
  <div class="metadata-row">
    <span><span data-testid="UserProfessionalCategory" class="field-category">Software company</span></span>
    <span data-testid="UserLocation" class="field-location">Earth</span>
    <span data-testid="UserUrl" class="field-website"><a href="https://x.com/AndroidDev/affiliates">Website</a></span>
    <span class="keep-joined">Joined January 2020</span>
  </div>
  <div class="count-row" style="padding:12px"><span><a class="field-count" href="/alice/following/?preview=1">12 Following</a></span><span><a class="field-count" href="/alice/verified_followers?preview=1">256 Followers</a></span></div>
  <div class="affiliates-row" style="padding:12px;margin-block:10px;min-height:64px"><div class="css-g5y9jx"><a href="/AndroidDev/affiliates" dir="ltr" role="link" class="field-affiliates css-146c3p1 r-bcqeeo r-1ttztb7 r-qvutc0 r-37j5jr r-a023e6 r-rjixqe r-16dba41 r-1loqt21" style="color: rgb(231, 233, 234);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3 r-1b43r93 r-1cwl3u0 r-b88u0q" style="color: rgb(231, 233, 234);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3">7</span></span> <span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3 r-1b43r93 r-1cwl3u0" style="color: rgb(113, 118, 123);"><span class="css-1jxf684 r-bcqeeo r-1ttztb7 r-qvutc0 r-poiln3">Affiliates</span></span></a></div></div>
  <div class="empty-follow-row" style="padding:12px;margin-block:10px;min-height:64px"><p><span class="empty-follow-message">Not followed by anyone you’re following</span></p></div>
  <div class="mutual-row" style="padding:12px"><div><span class="x-avatar">B</span><a class="field-mutual" href="/alice/followers_you_follow/?preview=1">Followed by Bob</a></div></div>`;

for (const variant of ['classic', 'modern']) {
  test(`${variant}: profile name, handle, header count and Search are independent on Photos`, async () => {
    const app = await launchCleanX();
    try {
      await useNativeAppearance(app.settings);
      const page = await createLayoutPage(app.context, variant);
      await page.goto('https://x.com/alice/media?filter=photo');
      await page.evaluate((modern) => {
        const toolbar = document.querySelector('.sticky')!;
        toolbar.id = 'native-toolbar';
        if (!modern) {
          toolbar.classList.remove('sticky');
        }
        const title = modern
          ? '<div><span><div dir="auto">Alice</div><span aria-label="Verified account">✓</span></span></div>'
          : '<h2 role="heading">Alice<span aria-label="Verified account">✓</span></h2>';
        const search = modern
          ? '<button class="search" aria-label="Buscar"><svg data-icon="icon-search"></svg></button>'
          : '<button class="search" data-testid="SearchProfile">Search</button>';
        toolbar.innerHTML = `
          <div ${modern ? '' : 'data-testid="TopNavBar"'}>
            <button id="back">Back</button>
            <div id="pinned-name">${title}<div id="total"><span>1,767</span> photos &amp; videos</div></div>
            ${search}<button id="follow">Follow</button>
          </div>`;
        const identity = modern
          ? `<span class="name-row" style="display:block;padding:9px">
              <h1 dir="auto">Alice</h1><div><span role="button" aria-label="Verified account">✓</span></div>
            </span>
            <span><span dir="ltr">@alice</span></span>`
          : `<div data-testid="UserName">
              <div class="name-row" style="padding:9px"><div dir="ltr"><span>Alice</span><button aria-label="Verified account">✓</button></div></div>
              <div><div dir="ltr"><span>@alice</span></div></div>
            </div>`;
        document.querySelector('#profile')!.innerHTML = `
          <a href="/alice/photo" id="avatar">Profile photo</a>
          <div id="identity" style="padding:12px">${identity}</div>
          <div data-testid="UserDescription"><span>Alice</span><span>1,767 photos &amp; videos</span></div>
          <button aria-label="Search" id="other-search">Search</button>`;
        toolbar.insertAdjacentHTML(
          'beforeend',
          '<div role="dialog"><h2>Alice</h2><div>10 posts</div><button aria-label="Search">Search</button></div>',
        );
        document.querySelector('#profile')!.insertAdjacentHTML(
          'afterend',
          `<div data-testid="HoverCard">${identity}</div><article id="other-post">${identity}</article>`,
        );
      }, variant === 'modern');
      const total = page.locator('#total');
      const name = page.locator('#identity .name-row');
      const handle = page.locator('#identity').getByText('@alice', { exact: true });
      const search = page.locator('#native-toolbar .search');
      const original = await page.locator('#profile').innerHTML();
      const toggle = (name: string) => app.settings.getByRole('switch', { name, exact: true });
      for (const item of [name, handle, total, search]) {
        await expect(item).toBeVisible();
      }

      await toggle('Hide user name').check();
      await expect(name).toHaveCSS('display', 'none');
      await expect(handle).toBeVisible();
      await expect(total).toBeVisible();
      await expect(search).toBeVisible();
      await toggle('Hide user handle').check();
      await expect(page.locator('#identity')).toHaveCSS('display', 'none');
      await toggle('Hide user name').uncheck();
      await expect(name).toBeVisible();
      await expect(handle).toBeHidden();
      await toggle('Hide user handle').uncheck();
      await toggle('Hide profile header count').check();
      await expect(total).toBeHidden();
      await expect(name).toBeVisible();
      await expect(handle).toBeVisible();
      await expect(search).toBeVisible();
      await toggle('Hide profile search').check();
      await expect(total).toBeHidden();
      await expect(name).toBeVisible();
      await toggle('Hide user name').check();
      await expect(search).toBeHidden();
      await expect(page.locator('form[role="search"]')).toBeVisible();
      await expect(name).toBeHidden();
      await expect(handle).toBeVisible();
      await expect(page.locator('#pinned-name [aria-label="Verified account"]')).toBeVisible();
      for (const selector of [
        '#avatar', '#back', '#follow', '#other-search', '#other-post .name-row',
        '[data-testid="HoverCard"] .name-row', '[data-testid="UserDescription"] span:last-child',
        '[role="dialog"] div', '[role="dialog"] button',
      ]) {
        await expect(page.locator(selector)).toBeVisible();
      }

      await total.evaluate((el) => {
        el.textContent = 'Follows you';
      });
      await expect(total).toBeVisible();
      await total.evaluate((el) => {
        el.textContent = '12.3K posts';
      });
      await expect(total).toBeHidden();
      await toggle('Hide profile header count').uncheck();
      await expect(total).toBeVisible();
      await expect(search).toBeHidden();
      await toggle('Hide profile header count').check();
      await page.locator('#profile').evaluate((el, markup) => {
        el.innerHTML = markup;
      }, original);
      await expect(name).toBeHidden();
      await page.evaluate(() => history.pushState({}, '', '/alice/status/123'));
      for (const item of [name, handle, total, search]) {
        await expect(item).toBeVisible();
      }
      await page.evaluate(() => history.pushState({}, '', '/alice'));
      for (const item of [name, total, search]) {
        await expect(item).toBeHidden();
      }
      await setPreferences(app.settings, { enabled: false });
      await expect(page.locator('#profile')).toHaveJSProperty('innerHTML', original);
      await expect(total).toBeVisible();
      await expect(search).toBeVisible();
    } finally {
      await app.close();
    }
  });

  test(`${variant}: Hide communities removes only profile cards and their spacing`, async () => {
    const app = await launchCleanX();
    try {
      await useNativeAppearance(app.settings);
      const page = await createLayoutPage(app.context, variant);
      await page.goto('https://x.com/alice/media?filter=photo');
      await page.evaluate((classic) => {
        const profile = document.querySelector('#profile')!;
        const card = `<a role="link" href="/i/communities/123">
          <div><span>${classic ? 'Communities' : 'Comunidades'}</span></div>
          <div><strong>Book club</strong><span>200 Members</span></div>
        </a>`;
        const space = document.createElement('div');
        space.id = 'communities';
        space.style.padding = '16px';
        space.innerHTML = card;
        if (classic) {
          // The card sits beside the details, outside the named profile fields.
          profile.removeAttribute('data-testid');
          profile.after(space);
        } else {
          profile.append(space);
        }
        for (const selector of ['#bio', '#website', '#post']) {
          document.querySelector(selector)!.insertAdjacentHTML('beforeend', card);
        }
        profile.insertAdjacentHTML('beforeend', `
          <div data-testid="HoverCard">${card}</div>
          <div role="dialog">${card}</div>
          <a id="plain-community" href="/i/communities/123">Visit community</a>
          <div id="external">${card.replace('/i/', 'https://example.org/i/')}</div>
          <div data-testid="verified_profile_visitor_upsell">Get verified</div>`);
        document.querySelector('[role="tablist"]')!.insertAdjacentHTML(
          'afterend',
          `<div id="after-tabs">${card}</div>`,
        );
      }, variant === 'classic');

      const space = page.locator('#communities');
      const original = await space.innerHTML();
      const toggle = app.settings.getByRole('switch', { name: 'Hide communities', exact: true });
      await expect(space).toBeVisible();
      await toggle.check();
      await expect(space).toHaveCSS('display', 'none');
      for (const selector of [
        '#bio', '#website', '#post', '[data-testid="HoverCard"]', '[role="dialog"]',
        '#after-tabs', '#external',
      ]) {
        await expect(page.locator(`${selector} a[href*="/i/communities/"]`)).toBeVisible();
      }
      await expect(page.locator('#plain-community')).toBeVisible();
      await expect(page.locator('[data-testid="verified_profile_visitor_upsell"]')).toBeVisible();
      await expect(page.getByRole('tablist')).toBeVisible();
      await toggle.uncheck();
      await expect(space).toHaveJSProperty('innerHTML', original);
      await expect(space).toBeVisible();

      await setPreferences(app.settings, { hideProfileCommunities: true, minimalLayout: true });
      await space.evaluate((el, html) => {
        el.innerHTML = html.replace('/i/communities/123', 'https://x.com/i/communities/456/?ref=profile');
      }, original);
      await expect(space.locator('a')).toHaveCSS('display', 'none');
      await page.evaluate(() => history.pushState({}, '', '/i/communities/456'));
      await expect(space).toBeVisible();
      await page.evaluate(() => history.pushState({}, '', '/alice'));
      await expect(space).toBeHidden();
      await setPreferences(app.settings, { enabled: false });
      await expect(space.locator('a')).toBeVisible();
    } finally {
      await app.close();
    }
  });

  test(`${variant}: profile detail toggles apply independently to dynamic cards and restore fields`, async () => {
    const app = await launchCleanX();
    try {
      const markup =
        variant === 'modern'
          ? details
              .replace(
                'data-testid="UserDescription" class="field-bio"',
                'dir="auto" class="field-bio whitespace-pre-wrap"',
              )
              .replace(
                'data-testid="UserDescriptionTranslation"',
                'data-profile-bio-translation',
              )
              .replace(
                '<span data-testid="UserLocation" class="field-location">',
                '<span class="field-location"><svg data-icon="icon-location-pin"></svg>',
              )
              .replace(
                '<span data-testid="UserUrl" class="field-website">',
                '<span class="field-website"><svg data-icon="icon-link"></svg>',
              )
              .replaceAll(
                'Not followed by anyone you’re following',
                "Not  followed\nby anyone\u00a0you're following",
              )
          : details;
      const page = await createLayoutPage(app.context, variant);
      await page.goto(
        variant === 'modern'
          ? 'https://x.com/alice/media?filter=photo'
          : 'https://x.com/alice',
      );
      await page.locator('#profile').evaluate((el, markup) => {
        el.innerHTML = markup;
      }, markup);
      await page.evaluate((markup) => {
        document.body.insertAdjacentHTML(
          'beforeend',
          `
          <div data-testid="HoverCard" id="known-card">${markup}</div>
          <div data-slot="xds-popover-surface" id="generic-card">${markup}</div>
          <div role="dialog"><form id="editor">${markup}<textarea>Edit profile</textarea></form></div>
          <div data-slot="xds-popover-surface" id="unrelated"><span data-slot="xds-avatar">A</span><div data-testid="UserDescription">Not a profile</div><a href="https://example.org/alice/following">External link</a><p class="empty-follow-message">Not followed by anyone you’re following</p></div>`,
        );
        document
          .querySelector('#post')!
          .insertAdjacentHTML(
            'beforeend',
            `<div data-testid="HoverCard" id="post-lookalike">${markup}</div>`,
          );
        document
          .querySelector('#profile')!
          .insertAdjacentHTML(
            'afterend',
            '<section id="affiliates-directory"><h2>Affiliates</h2><div data-testid="UserCell"><div data-testid="UserName">Bob</div><a href="/bob/affiliates">7 Affiliates</a><button>Follow</button></div></section>',
          );
      }, markup);
      const toggles = {
        hideBio: '.field-bio, .translate, .translated, .bio-row',
        hideProfessionalCategory: '.field-category',
        hideLocation: '.field-location',
        hideWebsite: '.field-website',
        hideFollowCount:
          '.field-count, .count-row, .empty-follow-message, .empty-follow-row',
        hideAffiliates: '.field-affiliates, .affiliates-row',
        hideMutualFollowers: '.field-mutual, .mutual-row',
      };
      for (const [key, selector] of Object.entries(toggles)) {
        await setPreferences(app.settings, { [key]: true });
        for (const surface of ['#profile', '#known-card', '#generic-card']) {
          for (const field of await page
            .locator(surface)
            .locator(selector)
            .all()) {
            await expect(field).toBeHidden();
          }
          for (const [other, fields] of Object.entries(toggles)) {
            if (other !== key) {
              for (const field of await page
                .locator(surface)
                .locator(fields)
                .all()) {
                await expect(field).toBeVisible();
              }
            }
          }
          await expect(page.locator(`${surface} .keep-follow`)).toBeVisible();
          await expect(page.locator(`${surface} .keep-joined`)).toBeVisible();
        }
        for (const surface of ['#editor', '#post-lookalike']) {
          for (const field of await page
            .locator(surface)
            .locator(selector)
            .all()) {
            await expect(field).toBeVisible();
          }
        }
        await expect(
          page.locator('#unrelated [data-testid="UserDescription"]'),
        ).toBeVisible();
        await expect(
          page.locator('#unrelated .empty-follow-message'),
        ).toBeVisible();
        if (key === 'hideAffiliates') {
          for (const surface of ['#profile', '#known-card', '#generic-card']) {
            for (const field of [
              '.keep-bio-affiliates',
              '.keep-translated-affiliates',
              '.field-website a',
            ]) {
              await expect(page.locator(`${surface} ${field}`)).toBeVisible();
            }
            expect(
              await page
                .locator(`${surface} .affiliates-row`)
                .evaluate((el) => el.getBoundingClientRect().height),
            ).toBe(0);
          }
          const row = page.locator('#profile .affiliates-row');
          for (const [href, hidden] of [
            ['https://x.com/AndroidDev/affiliates/?preview=1#top', true],
            ['https://example.org/AndroidDev/affiliates', false],
            ['/AndroidDev/affiliates/extra', false],
            ['/settings/affiliates', false],
            ['/AndroidDev/affiliates', true],
          ] as const) {
            await row
              .locator('a')
              .evaluate((el, href) => el.setAttribute('href', href), href);
            if (hidden) {
              await expect(row).toBeHidden();
            } else {
              await expect(row).toBeVisible();
            }
          }
          // A rerender and localized text still match the native link destination.
          await row.evaluate((el) => {
            el.innerHTML =
              '<div><a class="field-affiliates" href="/AndroidDev/affiliates/"><span>8</span> <span>Afiliados</span></a></div>';
          });
          await expect(row.locator('a')).toBeHidden();
          await page.evaluate(() =>
            history.pushState({}, '', '/alice/affiliates'),
          );
          await expect(page.locator('#affiliates-directory h2')).toBeVisible();
          await expect(page.locator('#affiliates-directory a')).toBeVisible();
          await expect(
            page.locator('#affiliates-directory button'),
          ).toBeVisible();
          await page.evaluate(() =>
            history.pushState({}, '', '/alice/media?filter=photo'),
          );
          await expect(row).toBeHidden();
        }
        if (key === 'hideFollowCount') {
          for (const surface of ['#profile', '#known-card', '#generic-card']) {
            await expect(
              page.locator(`${surface} .keep-empty-bio`),
            ).toBeVisible();
            expect(
              await page
                .locator(`${surface} .empty-follow-row`)
                .evaluate((element) => element.getBoundingClientRect().height),
            ).toBe(0);
          }
          // Reused and replaced message nodes must not leave stale hiding marks.
          await page
            .locator('#profile .empty-follow-message')
            .evaluate((el) => {
              el.textContent = 'Followed by Bob';
            });
          await expect(
            page.locator('#profile .empty-follow-row'),
          ).toBeVisible();
          await page.locator('#profile .empty-follow-row').evaluate((el) => {
            el.innerHTML = `<p><span class="empty-follow-message">Not followed <span>by anyone</span> you're following</span></p>`;
          });
          await expect(page.locator('#profile .empty-follow-row')).toBeHidden();
        }
        await setPreferences(app.settings, { [key]: false });
        if (key === 'hideAffiliates') {
          await expect(page.locator('#profile .affiliates-row')).toBeVisible();
          await expect(
            page.locator('#profile .field-affiliates'),
          ).toBeVisible();
        }
        if (key === 'hideFollowCount') {
          for (const surface of ['#profile', '#known-card', '#generic-card']) {
            await expect(
              page.locator(`${surface} .empty-follow-row`),
            ).toBeVisible();
          }
        }
      }
      const all = Object.fromEntries(
        Object.keys(toggles).map((key) => [key, true]),
      );
      await setPreferences(app.settings, all);
      await page.evaluate((markup) => {
        history.pushState({}, '', '/home');
        document.querySelector('#generic-card')!.outerHTML =
          `<div role="tooltip" id="generic-card">${markup}</div>`;
        document.querySelector('#generic-card .translate')!.textContent =
          'Show original';
      }, markup);
      for (const selector of Object.values(toggles)) {
        for (const field of await page
          .locator('#generic-card')
          .locator(selector)
          .all()) {
          await expect(field).toBeHidden();
        }
      }
      await expect(page.locator('#generic-card .keep-follow')).toBeVisible();
      await setPreferences(app.settings, { hideProfessionalCategory: false });
      await expect(page.locator('#generic-card .field-category')).toBeVisible();
      await expect(page.locator('#generic-card .field-bio')).toBeHidden();
      await setPreferences(app.settings, { enabled: false });
      await expect(page.locator('#generic-card .bio-row')).toBeVisible();
      await expect(page.locator('#generic-card .count-row')).toBeVisible();
      await expect(page.locator('#generic-card .affiliates-row')).toBeVisible();
      await expect(
        page.locator('#generic-card .empty-follow-row'),
      ).toBeVisible();
      await expect(page.locator('#generic-card .mutual-row')).toBeVisible();
      await setPreferences(app.settings, { enabled: true });
      await expect(page.locator('#generic-card .bio-row')).toBeHidden();
      await expect(page.locator('#generic-card .affiliates-row')).toBeHidden();
      await clearPreferences(app.settings);
      await expect(page.locator('#generic-card .bio-row')).toBeVisible();
      await expect(page.locator('#generic-card .count-row')).toBeVisible();
      await expect(page.locator('#generic-card .affiliates-row')).toBeVisible();
      await expect(
        page.locator('#generic-card .empty-follow-row'),
      ).toBeVisible();
      // Ordinary website links can have the same words as a translation action.
      await page.evaluate(() => {
        history.pushState({}, '', '/alice');
        document.querySelector('#profile .translation-row')!.remove();
        document.querySelector('#profile .field-website a')!.textContent =
          'Show translation';
      });
      await setPreferences(app.settings, { hideBio: true });
      await expect(page.locator('#profile .field-bio')).toBeHidden();
      await expect(page.locator('#profile .field-website a')).toBeVisible();
    } finally {
      await app.close();
    }
  });
}

test('Hide bio collapses an unmarked hover bio without hiding the account or the post', async () => {
  const app = await launchCleanX();
  try {
    const bio = `<div dir="auto" style="overflow: hidden"><span>Drawing and design

      Avatar by </span><a href="/artist">@artist</a><br>
      <a href="https://example.org">Portfolio</a></div>`;
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<main><div data-testid="primaryColumn"><article>${bio}</article></div></main>`,
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/alice/status/123');
    await setPreferences(app.settings, { hideBio: true, hideFollowCount: true });
    await page.evaluate((bio) => {
      document.body.insertAdjacentHTML(
        'beforeend',
        `<div data-testid="HoverCard">
          <div data-testid="UserAvatar-Container-alice">Avatar</div>
          <button data-testid="42-unfollow">Following</button>
          <div><a href="/alice"><div dir="auto">Alice</div></a>
            <a href="/alice"><div dir="ltr"><span>@alice</span></div></a></div>
          <div dir="auto" id="account-label">Illustrator</div>
          <div id="bio-row" style="padding:12px">${bio}</div>
          <button>Translate bio</button>
          <a href="/alice/followers">12 Followers</a>
          <div data-testid="UserCell">${bio}</div>
        </div>`,
      );
    }, bio);
    const card = page.getByTestId('HoverCard');
    const row = card.locator('#bio-row');
    await expect(card.getByText('12 Followers')).toBeHidden();
    await expect(row).toHaveCSS('display', 'none');
    await expect(card.getByText('Translate bio')).toBeHidden();
    await expect(card.getByText('Alice', { exact: true })).toBeVisible();
    await expect(card.getByText('@alice')).toBeVisible();
    await expect(card.getByText('Illustrator')).toBeVisible();
    await expect(card.getByRole('button', { name: 'Following' })).toBeVisible();
    await expect(card.getByTestId('UserCell').getByText('Portfolio')).toBeVisible();
    await expect(page.getByRole('article').getByText('Portfolio')).toBeVisible();
    await setPreferences(app.settings, { hideBio: false });
    await expect(row.getByText('Portfolio')).toBeVisible();
    await expect(card.getByText('Translate bio')).toBeVisible();
    await expect(card.getByText('12 Followers')).toBeHidden();
    await setPreferences(app.settings, { hideBio: true, hideFollowCount: false });
    await expect(card.getByText('12 Followers')).toBeVisible();
    await card.locator('#account-label').evaluate((el) => el.remove());
    await row.evaluate((el) => {
      el.innerHTML = '<div dir="auto">Not followed by anyone you’re following</div>';
    });
    await expect(row).toBeVisible();
    await row.evaluate((el) => {
      el.innerHTML = '<div><span>A new bio</span></div>';
    });
    await expect(row.getByText('A new bio')).toBeVisible();
    await row.locator('div').evaluate((el) => {
      el.setAttribute('dir', 'auto');
    });
    await expect(row).toHaveCSS('display', 'none');
    await setPreferences(app.settings, { enabled: false });
    await expect(row.getByText('A new bio')).toBeVisible();
    await expect(card.getByText('12 Followers')).toBeVisible();
  } finally {
    await app.close();
  }
});

test('profile handles and parody labels collapse independently without hiding names or badges', async () => {
  const app = await launchCleanX();
  try {
    // Classic Photos header with a separate, nested mask beside the localized label.
    const identity = `<div data-testid="UserName">
      <div>
        <div>
          <div dir="ltr"><span>@artist</span><button aria-label="Verified account">✓</button></div>
          <div class="handle-row" style="padding:8px"><div dir="ltr"><span>@alice_1</span></div></div>
        </div>
        <div class="parody-row" style="padding:8px">
          <div><div><div><img width="16" height="16" alt="" src="/parody-mask.123.svg"></div></div>
          <div dir="ltr"><span>Parody account</span></div></div>
        </div>
      </div>
    </div>`;
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<main><div data-testid="primaryColumn">
          <div id="header">${identity}
            <div data-testid="UserDescription"><span>@alice_1</span><span>Parody account</span></div>
            <button>Following</button>
          </div>
          <article>${identity}</article>
          <div data-testid="UserCell">${identity}</div>
          <form>${identity}</form>
        </div></main>`,
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/alice_1/media?filter=photo');
    const header = page.locator('#header');
    const native = await header.innerHTML();
    const handle = header.locator('.handle-row');
    const parody = header.locator('.parody-row');
    await setPreferences(app.settings, { hideProfileHandle: true });
    await expect(handle).toHaveCSS('display', 'none');
    await expect(parody).toBeVisible();
    await setPreferences(app.settings, { hideParodyLabel: true });
    await expect(parody).toHaveCSS('display', 'none');
    await expect(handle).toBeHidden();
    await expect(header.getByText('@artist')).toBeVisible();
    await expect(header.getByRole('button', { name: 'Verified account' })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Following' })).toBeVisible();
    const bio = header.getByTestId('UserDescription');
    await expect(bio.getByText('@alice_1')).toBeVisible();
    await expect(bio.getByText('Parody account')).toBeVisible();
    for (const surface of ['article', '[data-testid="UserCell"]', 'form']) {
      await expect(page.locator(surface).getByText('@alice_1')).toBeVisible();
      await expect(page.locator(surface).getByText('Parody account')).toBeVisible();
    }
    await page.evaluate((identity) => {
      document.body.insertAdjacentHTML(
        'beforeend',
        `<div data-testid="HoverCard">${identity.replace('Parody account', 'Compte parodique')}</div>`,
      );
    }, identity);
    const card = page.getByTestId('HoverCard');
    await expect(card.locator('.parody-row')).toHaveCSS('display', 'none');
    await expect(card.locator('.handle-row')).toBeHidden();
    await card.locator('.handle-row').evaluate((row) => {
      row.textContent = 'Follows you';
    });
    await expect(card.getByText('Follows you')).toBeVisible();
    await expect(card.getByText('@artist')).toBeVisible();
    await card.locator('.handle-row').evaluate((row) => {
      row.textContent = '@alice_1';
    });
    await expect(card.locator('.handle-row')).toBeHidden();
    await setPreferences(app.settings, { hideProfileHandle: false });
    await expect(handle).toBeVisible();
    await expect(card.getByText('@alice_1')).toBeVisible();
    await expect(parody).toBeHidden();
    await setPreferences(app.settings, { enabled: false });
    await expect(header).toHaveJSProperty('innerHTML', native);
    await expect(card.getByText('Compte parodique')).toBeVisible();
    await expect(card.locator('img')).toBeVisible();
  } finally {
    await app.close();
  }
});

test('profile dates collapse the padded metadata row only while it is empty', async () => {
  const app = await launchCleanX();
  try {
    await app.context.route('https://x.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<main><div data-testid="primaryColumn" style="display:flex;flex-direction:column">
          <div id="name">Alice</div>
          <div id="details" style="margin-block:12px;min-height:40px">
            <div data-testid="UserProfileHeader_Items">
              <span data-testid="UserLocation">Earth</span>
              <span data-testid="UserBirthdate"><svg></svg>Born May 2</span>
              <div id="date-link" style="display:inline-flex;margin-right:12px">
                <a data-testid="UserJoinDate" href="/alice/about" role="none">
                  <svg></svg><span>Joined March 2020</span><svg></svg>
                </a>
              </div>
            </div>
          </div>
          <div role="tablist">Posts</div>
          <article><span data-testid="UserBirthdate">Post</span></article>
          <form><span data-testid="UserJoinDate">Edit profile</span></form>
        </div></main>`,
      }),
    );
    const page = await app.context.newPage();
    await page.goto('https://x.com/alice/media?filter=photo');
    const row = page.locator('#details');
    const dateLink = page.locator('#date-link');
    const location = row.getByTestId('UserLocation');
    const birthdate = row.getByTestId('UserBirthdate');
    await setPreferences(app.settings, { hideProfileJoinDate: true });
    await expect(dateLink).toHaveCSS('display', 'none');
    await expect(birthdate).toBeVisible();
    await setPreferences(app.settings, { hideProfileBirthdate: true });
    await expect(birthdate).toBeHidden();
    await expect(location).toBeVisible();
    await setPreferences(app.settings, { hideLocation: true });
    await expect(row).toHaveCSS('display', 'none');
    const name = await page.locator('#name').boundingBox();
    const tabs = await page.getByRole('tablist').boundingBox();
    expect(tabs!.y).toBe(name!.y + name!.height);
    await expect(page.locator('article span')).toBeVisible();
    await expect(page.locator('form span')).toBeVisible();
    await row.evaluate((el) => {
      el.firstElementChild!.insertAdjacentHTML('beforeend', '<span id="other">More info</span>');
    });
    await expect(page.locator('#other')).toBeVisible();
    await expect(dateLink).toBeHidden();
    await page.locator('#other').evaluate((el) => el.remove());
    await expect(row).toBeHidden();
    await setPreferences(app.settings, { hideProfileJoinDate: false });
    await expect(dateLink.locator('a')).toBeVisible();
    await expect(birthdate).toBeHidden();
    await clearPreferences(app.settings);
    await expect(birthdate).toBeVisible();
    await expect(location).toBeVisible();
  } finally {
    await app.close();
  }
});

for (const name of [
  'Hide professional category',
  'Hide verification banner',
  'Hide user name',
  'Hide user handle',
  'Hide profile header count',
  'Hide profile search',
  'Hide parody account label',
  'Hide date of birth',
  'Hide date joined',
  'Hide affiliates',
  'Hide communities',
]) {
  test(`${name} defaults off, persists and syncs between options and popup`, async () => {
    const app = await launchCleanX();
    try {
      const toggle = app.settings.getByRole('switch', {
        name,
        exact: true,
      });
      await expect(toggle).not.toBeChecked();
      if (name === 'Hide affiliates') {
        await expect(
          app.settings.locator(
            '.profile-details .setting-row:has(#hideFollowCount) + .setting-row input',
          ),
        ).toHaveAttribute('id', 'hideAffiliates');
      }
      await toggle.check();
      const key = await toggle.evaluate((input) => input.id);
      await expectSavedPreference(app.settings, key, true);
      await app.settings.reload();
      await expect(toggle).toBeChecked();
      const popup = await app.context.newPage();
      await popup.goto(`chrome-extension://${app.id}/popup.html`);
      const popupToggle = popup.getByRole('switch', {
        name,
        exact: true,
      });
      await expect(popupToggle).toBeChecked();
      await popupToggle.uncheck();
      await expect(toggle).not.toBeChecked();
      await toggle.check();
      await expect(popupToggle).toBeChecked();
      await clearPreferences(app.settings);
      await expect(toggle).not.toBeChecked();
      await expect(popupToggle).not.toBeChecked();
    } finally {
      await app.close();
    }
  });
}
