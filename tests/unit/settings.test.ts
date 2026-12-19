import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isProfilePath, matchNavigation } from '../../src/content/selectors.ts';
import { withoutNotificationCount } from '../../src/content/title.ts';
import {
  countChanges,
  defaultSettings,
  fromStorage,
  normalizeSettings,
  resetSettings,
  saveSettings,
} from '../../src/shared/settings.ts';

test('install defaults enable minimal layout and Open Sans only', () => {
  const settings = defaultSettings();
  assert.equal(settings.enabled, true);
  assert.equal(settings.minimalLayout, true);
  assert.equal(settings.openSans, true);
  assert.equal(settings.followingDefault, false);
  assert.equal(settings.showDetails, false);
  assert.equal(countChanges(settings), 2);
  const saved = fromStorage({
    'cleanx.minimalLayout': false,
    'cleanx.openSans': false,
    'cleanx.showDetails': true,
  });
  assert.equal(countChanges(saved), 0);
  assert.equal(settings.timelineWidth, null);
  assert.equal(settings.navigationLabels, 'default');
  assert.equal(settings.profileDefaultPage, 'default');
  assert.equal(settings.hideGrokSummaries, false);
  assert.equal(settings.hideProfessionalCategory, false);
  assert.equal(settings.hideAccountButton, false);
  assert.equal(settings.hideMore, false);
  assert.equal(settings.hideBookmarkCount, false);
  assert.equal(settings.hideBoostButton, false);
  assert.equal(settings.hideVerificationBanner, false);
  assert.equal(settings.hideProfileHandle, false);
  assert.equal(settings.hideParodyLabel, false);
  assert.equal(settings.hideProfileBirthdate, false);
  assert.equal(settings.hideProfileJoinDate, false);
  assert.equal(settings.hideAffiliates, false);
});

test('corrupt or obsolete storage does not accidentally activate features', () => {
  const result = fromStorage({
    'cleanx.minimalLayout': false,
    'cleanx.openSans': false,
    'cleanx.hideBio': 'false',
    'cleanx.timelineWidth': 9000,
    'cleanx.navigationLabels': 'unexpected',
    hideBio: true,
    'cleanx.enabled': false,
    'cleanx.hideStickyHeader': true,
    'cleanx.hideBirthdate': true,
    'cleanx.hideNav.lists': true,
    'cleanx.hideNav.communities': true,
    'cleanx.hideNav.jobs': true,
    'cleanx.hideNav.topics': true,
    'cleanx.hideNav.verifiedOrgs': true,
    'cleanx.hideProfileBirthdate': 'true',
    'cleanx.hideProfileJoinDate': 1,
    'cleanx.hideAccountButton': 1,
    'cleanx.hideMore': null,
    'cleanx.hideBookmarkCount': 'true',
    'cleanx.hideBoostButton': 'true',
    'cleanx.hideVerificationBanner': 'true',
    'cleanx.hideAffiliates': 'true',
  });
  assert.equal(result.enabled, false);
  assert.equal(countChanges(result), 0);
  assert.equal(Object.hasOwn(result, 'hideStickyHeader'), false);
  assert.equal(Object.hasOwn(result, 'hideBirthdate'), false);
  assert.equal(
    normalizeSettings({ hideBio: true, timelineWidth: 750 }).timelineWidth,
    750,
  );
  const previousPreferences = fromStorage({
    'cleanx.hideFollowCount': true,
    'cleanx.hideReplyCount': true,
  });
  assert.equal(previousPreferences.hideFollowCount, true);
  assert.equal(previousPreferences.hideReplyCount, true);
  assert.equal(previousPreferences.hideGrokSummaries, false);
  assert.equal(previousPreferences.hideProfessionalCategory, false);
  assert.equal(previousPreferences.hideBookmarkCount, false);
  assert.equal(previousPreferences.hideBoostButton, false);
  assert.equal(previousPreferences.hideVerificationBanner, false);
  assert.equal(previousPreferences.hideAffiliates, false);
  assert.equal(
    fromStorage({ 'cleanx.hideAffiliates': true }).hideAffiliates,
    true,
  );
  assert.equal(
    fromStorage({ 'cleanx.hideVerificationBanner': true })
      .hideVerificationBanner,
    true,
  );
  assert.equal(
    fromStorage({ 'cleanx.hideProfessionalCategory': true })
      .hideProfessionalCategory,
    true,
  );
});

test('saved timeline widths from 600–1000px in 25px steps load unchanged', () => {
  for (let width = 600; width <= 1000; width += 25) {
    const settings = fromStorage({ 'cleanx.timelineWidth': width });
    assert.equal(settings.timelineWidth, width);
    assert.equal(countChanges(settings), 3);
  }
});

test('invalid timeline widths leave the native default in place', () => {
  for (const width of [575, 610, 825.5, 990, 1025, '1000', NaN, Infinity, null]) {
    assert.equal(
      normalizeSettings({ timelineWidth: width }).timelineWidth,
      null,
    );
  }
});

test('reset removes retired preferences while preserving unrelated storage', async () => {
  const stored: Record<string, unknown> = {
    'cleanx.version': 1,
    'cleanx.hideStickyHeader': true,
    'cleanx.trendsOnHome': true,
    'cleanx.hideBirthdate': true,
    'cleanx.hideNav.lists': true,
    'cleanx.hideNav.communities': true,
    'cleanx.hideNav.creatorStudio': true,
    'cleanx.hideNav.jobs': true,
    'cleanx.hideNav.topics': true,
    'cleanx.hideNav.verifiedOrgs': true,
    'cleanx.hideProfileBirthdate': true,
    'cleanx.hideProfileJoinDate': true,
    'cleanx.timelineWidth': 1000,
    'cleanx.hideBio': true,
    'cleanx.hideProfessionalCategory': true,
    'cleanx.hideAccountButton': true,
    'cleanx.hideMore': true,
    'cleanx.hideBookmarkCount': true,
    'cleanx.hideBoostButton': true,
    'cleanx.hideVerificationBanner': true,
    'cleanx.hideProfileHandle': true,
    'cleanx.hideParodyLabel': true,
    'cleanx.hideAffiliates': true,
    'cleanx.profileDefaultPage': 'photos',
    unrelated: 'keep',
  };
  const previous = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        remove: async (keys: string[]) => {
          for (const key of keys) {
            delete stored[key];
          }
        },
      },
    },
  } as unknown as typeof chrome;
  try {
    await resetSettings();
    assert.deepEqual(stored, { unrelated: 'keep' });
  } finally {
    globalThis.chrome = previous;
  }
});

test('changing a single control writes only that setting and the schema version', async () => {
  let saved: unknown;
  const previous = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        set: async (value: unknown) => {
          saved = value;
        },
      },
    },
  } as unknown as typeof chrome;
  try {
    await saveSettings({ hideBio: true });
    assert.deepEqual(saved, { 'cleanx.version': 1, 'cleanx.hideBio': true });
    await saveSettings({ timelineWidth: 825 });
    assert.deepEqual(saved, { 'cleanx.version': 1, 'cleanx.timelineWidth': 825 });
    await saveSettings({ hideBookmarkCount: true });
    assert.deepEqual(saved, {
      'cleanx.version': 1,
      'cleanx.hideBookmarkCount': true,
    });
    assert.equal(
      countChanges(fromStorage(saved as Record<string, unknown>)),
      3,
    );
    await saveSettings({ hideAffiliates: true });
    assert.deepEqual(saved, {
      'cleanx.version': 1,
      'cleanx.hideAffiliates': true,
    });
    assert.equal(
      countChanges(fromStorage(saved as Record<string, unknown>)),
      3,
    );
  } finally {
    globalThis.chrome = previous;
  }
});

test('profile detection excludes application routes and status pages', () => {
  for (const path of [
    '/alice',
    '/alice/media',
    '/alice/all',
    '/ALICE/with_replies',
    '/alice/followers_you_follow',
  ]) {
    assert.equal(isProfilePath(path), true, path);
  }
  for (const path of [
    '/home',
    '/search',
    '/i/chat',
    '/settings/profile',
    '/alice/status/123',
    '/calls',
    '/some-long-handle-over15',
  ]) {
    assert.equal(isProfilePath(path), false, path);
  }
});

test('profile default accepts only supported destinations and counts as one preference', async () => {
  for (const value of ['all', 'media', 'photos']) {
    const settings = fromStorage({ 'cleanx.profileDefaultPage': value });
    assert.equal(settings.profileDefaultPage, value);
    assert.equal(countChanges(settings), 3);
  }
  for (const value of ['default', 'video', '/alice/all', true, null, 1]) {
    const settings = fromStorage({ 'cleanx.profileDefaultPage': value });
    assert.equal(settings.profileDefaultPage, 'default');
    assert.equal(countChanges(settings), 2);
  }
  let saved: unknown;
  const previous = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        set: async (value: unknown) => {
          saved = value;
        },
      },
    },
  } as unknown as typeof chrome;
  try {
    await saveSettings({ profileDefaultPage: 'photos' });
    assert.deepEqual(saved, {
      'cleanx.version': 1,
      'cleanx.profileDefaultPage': 'photos',
    });
  } finally {
    globalThis.chrome = previous;
  }
});

test('navigation recognizes current and legacy routes for the same saved shortcuts', () => {
  assert.equal(matchNavigation('/i/chat/calls', '', '', '', false), 'calls');
  assert.equal(
    matchNavigation('/i/chat', '?tab=calls', '', '', false),
    'calls',
  );
  assert.equal(matchNavigation('/i/chat', '', '', '', false), 'messages');
  assert.equal(matchNavigation('/messages', '', '', '', false), 'messages');
  assert.equal(matchNavigation('/i/history', '', '', '', false), 'bookmarks');
  assert.equal(matchNavigation('/i/bookmarks', '', '', '', false), 'bookmarks');
  assert.equal(matchNavigation('/jobs', '', 'Profile', '', true), 'profile');
  assert.equal(
    matchNavigation(
      '/alice/status/42',
      '',
      'This post is about calls',
      '',
      false,
    ),
    null,
  );
});

test('Creator Studio uses the saved shortcut for current and legacy links', () => {
  const saved = fromStorage({ 'cleanx.hideNav.creatorStudio': true });
  assert.equal(saved['hideNav.creatorStudio'], true);
  for (const path of [
    '/i/jf/creators/studio',
    '/i/jf/creators/studio/',
    '/i/creator-studio',
    '/i/creator_studio',
    '/i/creatorstudio',
    '/i/creators',
    '/i/studio',
  ]) {
    assert.equal(matchNavigation(path, '', '', '', false), 'creatorStudio', path);
  }
  assert.equal(matchNavigation('', '', 'Creator Studio', '', false), 'creatorStudio');
  for (const label of [
    'Creator Studio',
    'Creator StudioCreator Studio',
    'Creator Studio Creator Studio',
  ]) {
    assert.equal(matchNavigation('/i/jf/creators', '', label, '', false), 'creatorStudio');
  }
  assert.equal(matchNavigation('/i/jf/creators', '', 'Creator Studio tools', '', false), null);
  assert.equal(
    matchNavigation('', '', '', 'AppTabBar_CreatorStudio_Link', false),
    'creatorStudio',
  );
  assert.equal(matchNavigation('/i/jf/creators', '', '', '', false), null);
  assert.equal(matchNavigation('/i/jf/creators/studio-tools', '', '', '', false), null);
});

test('Premium navigation recognizes signup routes and the native test ID independently', () => {
  for (const path of [
    '/i/premium_sign_up',
    '/i/premium_sign_up/?source=nav',
    '/i/premium_sign_up/checkout',
    '/i/premium',
    '/i/premium/features',
    '/i/verified-choose',
    '/i/verified-get-verified',
    '/settings/premium',
  ]) {
    const url = new URL(path, 'https://x.com');
    assert.equal(
      matchNavigation(url.pathname, url.search, '', '', false),
      'premium',
      path,
    );
  }
  assert.equal(
    matchNavigation('', '', '', 'premium-signup-tab', false),
    'premium',
  );
  for (const path of [
    '/i/premium_sign_up_extra',
    '/i/premiumish',
    '/alice/premium_sign_up',
  ]) {
    assert.equal(matchNavigation(path, '', 'Premium', '', false), null, path);
  }
});

test('notification stripping preserves ordinary title text and only removes count prefixes', () => {
  assert.equal(withoutNotificationCount('(12) (2) Home / X'), 'Home / X');
  assert.equal(withoutNotificationCount('(99+) Messages / X'), 'Messages / X');
  assert.equal(
    withoutNotificationCount('A post about (12) things / X'),
    'A post about (12) things / X',
  );
  assert.equal(
    withoutNotificationCount('(draft) My title'),
    '(draft) My title',
  );
});
