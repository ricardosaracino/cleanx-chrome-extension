export const booleanSettings = {
  minimalLayout: { label: 'Minimal layout' },
  openSans: { label: 'Use Open Sans font' },

  centerNavigation: { label: 'Center navigation vertically' },
  hideLogo: { label: 'Hide X logo' },
  hideAccountButton: { label: 'Hide account' },
  hideMore: { label: 'Hide More menu' },

  hideUnreadBadge: { label: 'Hide unread badges' },
  hideTrends: { label: 'Hide Trends' },
  hideSuggestions: { label: 'Hide follow suggestions' },
  hideTimelineTabs: { label: 'Hide home timeline tabs' },
  hideTimelineBorders: { label: 'Hide timeline borders' },
  hidePostBorders: { label: 'Hide post borders' },
  hideGrokDrawer: { label: 'Hide Grok button' },
  hideGrokSummaries: { label: 'Hide Grok summaries' },
  hideSearch: { label: 'Hide search bar' },
  transparentSearch: { label: 'Transparent search bar' },
  hidePostButton: { label: 'Hide post button' },
  transparentPostButton: { label: 'Transparent Post button' },
  hideTitleNotifications: { label: 'Hide tab notifications' },

  hideViewCount: { label: 'Hide view counts' },
  hideReplyCount: { label: 'Hide reply counts' },
  hideRepostCount: { label: 'Hide repost counts' },
  hideLikeCount: { label: 'Hide like counts' },
  hideBookmarkCount: { label: 'Hide bookmark counts' },
  hidePromoted: { label: 'Hide promoted posts' },
  hideBoostButton: { label: 'Hide Boost button' },

  hideVerificationBanner: { label: 'Hide verification banner' },
  hideProfileName: { label: 'Hide user name' },
  hideProfileHandle: { label: 'Hide user handle' },
  hideProfileHeaderCount: { label: 'Hide profile header count' },
  hideProfileSearch: { label: 'Hide profile search' },
  hideParodyLabel: { label: 'Hide parody account label' },
  hideBio: { label: 'Hide bio' },
  hideProfessionalCategory: { label: 'Hide professional category' },
  hideLocation: { label: 'Hide location' },
  hideWebsite: { label: 'Hide website' },
  // Keep the retired hideBirthdate key inert on upgrade.
  hideProfileBirthdate: { label: 'Hide date of birth' },
  hideProfileJoinDate: { label: 'Hide date joined' },
  hideFollowCount: { label: 'Hide followers & following counts' },
  hideAffiliates: { label: 'Hide affiliates' },
  hideMutualFollowers: { label: 'Hide “Followed by”' },
  hideProfileCommunities: { label: 'Hide communities' },
} as const;

// Keep the original storage IDs when X renames a shortcut.
export const navigationItems = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'explore', label: 'Explore', icon: 'search' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
  { id: 'messages', label: 'Chat', icon: 'chat' },
  { id: 'calls', label: 'Calls', icon: 'phone' },
  { id: 'grok', label: 'Grok', icon: 'spark' },
  { id: 'premium', label: 'Subscription', icon: 'diamond' },
  { id: 'bookmarks', label: 'History', icon: 'bookmark' },
  { id: 'creatorStudio', label: 'Creator Studio', icon: 'studio' },
  { id: 'articles', label: 'Articles', icon: 'article' },
  { id: 'profile', label: 'Profile', icon: 'person' },
] as const;

export type BooleanKey = keyof typeof booleanSettings;

export type NavigationId = (typeof navigationItems)[number]['id'];

type NavigationKey = `hideNav.${NavigationId}`;

type LabelMode = 'default' | 'hover' | 'never';

export type ProfileDefaultPage = 'default' | 'all' | 'media' | 'photos';

export type Settings = {
  version: 1;
  enabled: boolean;
  showDetails: boolean;
  followingDefault: boolean;
  timelineWidth: number | null;
  navigationLabels: LabelMode;
  profileDefaultPage: ProfileDefaultPage;
} & Record<BooleanKey, boolean> &
  Record<NavigationKey, boolean>;

export type SettingsPatch = Partial<Omit<Settings, 'version'>>;

const STORAGE_PREFIX = 'cleanx.';

const STORAGE_VERSION = `${STORAGE_PREFIX}version`;

const toggleKeys = [
  'followingDefault',
  ...(Object.keys(booleanSettings) as BooleanKey[]),
  ...navigationItems.map((item) => `hideNav.${item.id}` as const),
] as const;

const booleanKeys = ['enabled', 'showDetails', ...toggleKeys] as const;

const settingKeys = [
  ...booleanKeys,
  'timelineWidth',
  'navigationLabels',
  'profileDefaultPage',
] as const;

const preferenceKeys = new Map(settingKeys.map((key) => [STORAGE_PREFIX + key, key]));

const storageKeys = [...preferenceKeys.keys()];

const defaults: Settings = {
  version: 1,
  enabled: true,
  showDetails: false,
  timelineWidth: null,
  navigationLabels: 'default',
  profileDefaultPage: 'default',
  ...(Object.fromEntries(toggleKeys.map((key) => [key, false])) as Record<
    (typeof toggleKeys)[number],
    boolean
  >),
  minimalLayout: true,
  openSans: true,
};

export const timelineWidthRange = { min: 600, max: 1000, step: 25 } as const;

export function defaultSettings(): Settings {

  return { ...defaults };
}

export function normalizeSettings(input: Record<string, unknown>): Settings {

  const output = defaultSettings();

  for (const key of booleanKeys) {
    if (typeof input[key] === 'boolean') {
      output[key] = input[key];
    }
  }

  const { min, max, step } = timelineWidthRange;

  const width = input.timelineWidth;

  if (typeof width === 'number' && width >= min && width <= max && (width - min) % step === 0) {
    output.timelineWidth = width;
  }

  if (input.navigationLabels === 'hover' || input.navigationLabels === 'never') {
    output.navigationLabels = input.navigationLabels;
  }

  const tab = input.profileDefaultPage;

  if (tab === 'all' || tab === 'media' || tab === 'photos') {
    output.profileDefaultPage = tab;
  }

  return output;
}

export function fromStorage(stored: Record<string, unknown>): Settings {

  const input: Record<string, unknown> = {};

  for (const [storageKey, value] of Object.entries(stored)) {
    const key = preferenceKeys.get(storageKey);

    if (key) {
      input[key] = value;
    }
  }

  return normalizeSettings(input);
}

export function countChanges(settings: Settings): number {

  return (
    toggleKeys.filter((key) => settings[key]).length +
    Number(settings.timelineWidth !== null) +
    Number(settings.navigationLabels !== 'default') +
    Number(settings.profileDefaultPage !== 'default')
  );
}

export async function loadSettings(): Promise<Settings> {

  return fromStorage(await chrome.storage.local.get(storageKeys));
}

// Separate storage keys prevent unrelated changes from two open settings pages overwriting each other.
export async function saveSettings(patch: SettingsPatch): Promise<void> {

  const normalized = normalizeSettings(patch);

  const changes: Record<string, unknown> = { [STORAGE_VERSION]: defaults.version };

  for (const key of settingKeys) {
    if (Object.hasOwn(patch, key)) {
      changes[`${STORAGE_PREFIX}${key}`] = normalized[key];
    }
  }

  await chrome.storage.local.set(changes);
}

// Subscribe before reading so a change during startup wins over an older snapshot.
export function watchSettings(
  callback: (settings: Settings) => void,
  onError: (error: unknown) => void,
): () => void {

  let stored: Record<string, unknown> = {};
  let ready = false;
  let stopped = false;

  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {

    if (area !== 'local' || stopped) {
      return;
    }

    let changed = false;

    for (const [key, change] of Object.entries(changes)) {
      if (preferenceKeys.has(key)) {
        // A removed key must also override an in-flight read and restore its default.
        stored[key] = change.newValue;
        changed = true;
      }
    }

    if (ready && changed) {
      callback(fromStorage(stored));
    }
  };

  const stop = () => {

    if (!stopped) {
      stopped = true;
      chrome.storage.onChanged.removeListener(listener);
    }
  };

  chrome.storage.onChanged.addListener(listener);

  void chrome.storage.local
    .get(storageKeys)
    .then((snapshot) => {

      if (!stopped) {
        stored = { ...snapshot, ...stored };
        ready = true;
        callback(fromStorage(stored));
      }
    })
    .catch((error: unknown) => {

      if (!stopped) {
        stop();
        onError(error);
      }
    });

  return stop;
}
