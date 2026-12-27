import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isProfilePath, matchNavigation } from '../../src/content/selectors.ts';
import { withoutNotificationCount } from '../../src/content/title.ts';
import {
  countChanges,
  defaultSettings,
  fromStorage,
  normalizeSettings,
  saveSettings,
  watchSettings,
  type Settings,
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
  assert.equal(settings.hideProfileName, false);
  assert.equal(settings.hideProfileHandle, false);
  assert.equal(settings.hideProfileHeaderCount, false);
  assert.equal(settings.hideProfileSearch, false);
  assert.equal(settings.hideParodyLabel, false);
  assert.equal(settings.hideProfileBirthdate, false);
  assert.equal(settings.hideProfileJoinDate, false);
  assert.equal(settings.hideAffiliates, false);
  assert.equal(settings.hideProfileCommunities, false);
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
    'cleanx.trendsOnHome': true,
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
    'cleanx.hideProfileName': 'true',
    'cleanx.hideProfileHeaderCount': 1,
    'cleanx.hideProfileSearch': 'false',
    'cleanx.hideAffiliates': 'true',
    'cleanx.hideProfileCommunities': 'true',
  });
  assert.equal(result.enabled, false);
  assert.equal(result.hideProfileCommunities, false);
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

test('changing a settings snapshot cannot change future defaults', () => {
  const settings = defaultSettings();
  settings.hideBio = true;
  settings.minimalLayout = false;
  assert.equal(defaultSettings().hideBio, false);
  assert.equal(defaultSettings().minimalLayout, true);
});

type Listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => void;

function mockStorage(get: () => Promise<Record<string, unknown>>) {
  const previous = globalThis.chrome;
  const listeners = new Set<Listener>();
  const writes: unknown[] = [];
  globalThis.chrome = {
    storage: {
      local: {
        get,
        set: async (value: unknown) => {
          writes.push(value);
        },
      },
      onChanged: {
        addListener: (listener: Listener) => listeners.add(listener),
        removeListener: (listener: Listener) => listeners.delete(listener),
      },
    },
  } as unknown as typeof chrome;
  return {
    listeners,
    writes,
    notify(changes: Parameters<Listener>[0], area = 'local') {
      listeners.forEach((listener) => listener(changes, area));
    },
    restore() {
      globalThis.chrome = previous;
    },
  };
}

test('live changes win over a pending read and update only the affected local settings', async (t) => {
  let reads = 0;
  const storage = mockStorage(async () => {
    reads++;
    return { 'cleanx.hideBio': false, 'cleanx.minimalLayout': false, 'cleanx.timelineWidth': 725 };
  });
  t.after(storage.restore);
  const snapshots: Settings[] = [];
  const stop = watchSettings((settings) => snapshots.push(settings), (error) => {
    throw error;
  });
  storage.notify({
    'cleanx.hideBio': { newValue: true },
    'cleanx.minimalLayout': { oldValue: false },
  });
  assert.equal(snapshots.length, 0);
  await Promise.resolve();
  assert.deepEqual(snapshots, [{ ...defaultSettings(), hideBio: true, timelineWidth: 725 }]);

  storage.notify({ 'cleanx.hideBio': { newValue: false } }, 'sync');
  storage.notify({ 'cleanx.version': { newValue: 1 }, 'cleanx.trendsOnHome': { newValue: true } });
  assert.equal(snapshots.length, 1);
  storage.notify({
    'cleanx.timelineWidth': { newValue: 777 },
    'cleanx.hideBio': { oldValue: true },
    'cleanx.profileDefaultPage': { newValue: 'photos' },
  });
  assert.deepEqual(snapshots[1], { ...defaultSettings(), profileDefaultPage: 'photos' });
  assert.equal(reads, 1);
  stop();
  assert.equal(storage.listeners.size, 0);
});

test('stopping a settings watcher cancels pending startup callbacks', async (t) => {
  const storage = mockStorage(async () => ({}));
  t.after(storage.restore);
  const snapshots: Settings[] = [];
  const stop = watchSettings((settings) => snapshots.push(settings), (error) => {
    throw error;
  });
  stop();
  await Promise.resolve();
  assert.deepEqual(snapshots, []);
  assert.equal(storage.listeners.size, 0);
});

test('the settings watcher reports startup errors', async (t) => {
  const error = new Error('Storage unavailable');
  const storage = mockStorage(async () => {
    throw error;
  });
  t.after(storage.restore);
  const failure = new Promise<unknown>((resolve, reject) => {
    watchSettings(reject, resolve);
  });
  assert.equal(await failure, error);
  assert.equal(storage.listeners.size, 0);
});

test('changing a single control writes only that setting and the schema version', async (t) => {
  const storage = mockStorage(async () => ({}));
  t.after(storage.restore);
  for (const patch of [
    { hideBio: true },
    { timelineWidth: 825 },
    { hideBookmarkCount: true },
    { hideProfileName: true },
    { hideProfileHeaderCount: true },
    { hideProfileSearch: true },
    { hideAffiliates: true },
    { hideProfileCommunities: true },
    { profileDefaultPage: 'photos' },
  ] as const) {
    await saveSettings(patch);
    const [key, value] = Object.entries(patch)[0]!;
    const expected = { 'cleanx.version': 1, [`cleanx.${key}`]: value };
    assert.deepEqual(storage.writes.pop(), expected);
    assert.equal(countChanges(fromStorage(expected)), 3);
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

test('profile default accepts only supported destinations and counts as one preference', () => {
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
