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
  hideProfileHandle: { label: 'Hide user handle' },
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

export type LabelMode = 'default' | 'hover' | 'never';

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

type SettingKey = Exclude<keyof Settings, 'version'>;

const STORAGE_PREFIX = 'cleanx.';

const STORAGE_VERSION = `${STORAGE_PREFIX}version`;

const booleanKeys = Object.keys(booleanSettings) as BooleanKey[];

const navigationKeys = navigationItems.map((item) => `hideNav.${item.id}` as NavigationKey);

const toggleKeys = ['followingDefault', ...booleanKeys, ...navigationKeys] as const;

const settingKeys: SettingKey[] = [
  'enabled',
  'showDetails',
  'timelineWidth',
  'navigationLabels',
  'profileDefaultPage',
  ...toggleKeys,
];

export const timelineWidthRange = { min: 600, max: 1000, step: 25 } as const;

export function defaultSettings(): Settings {

  const flags = Object.fromEntries(toggleKeys.map((key) => [key, false])) as Record<
    (typeof toggleKeys)[number],
    boolean
  >;

  return {
    version: 1,
    enabled: true,
    showDetails: false,
    timelineWidth: null,
    navigationLabels: 'default',
    profileDefaultPage: 'default',
    ...flags,
    minimalLayout: true,
    openSans: true,
  };
}

export function normalizeSettings(input: Record<string, unknown>): Settings {

  const output = defaultSettings();

  for (const key of ['enabled', 'showDetails', ...toggleKeys] as const) {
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

  if (['default', 'all', 'media', 'photos'].includes(input.profileDefaultPage as string)) {
    output.profileDefaultPage = input.profileDefaultPage as ProfileDefaultPage;
  }

  return output;
}

export function fromStorage(stored: Record<string, unknown>): Settings {

  return normalizeSettings(
    Object.fromEntries(settingKeys.map((key) => [key, stored[`${STORAGE_PREFIX}${key}`]])),
  );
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

  return fromStorage(
    await chrome.storage.local.get(settingKeys.map((key) => `${STORAGE_PREFIX}${key}`)),
  );
}

// Separate storage keys prevent unrelated changes from two open settings pages overwriting each other.
export async function saveSettings(patch: Partial<Omit<Settings, 'version'>>): Promise<void> {

  const normalized = normalizeSettings(patch);

  const changes: Record<string, unknown> = { [STORAGE_VERSION]: 1 };

  for (const key of settingKeys) {
    if (Object.hasOwn(patch, key)) {
      changes[`${STORAGE_PREFIX}${key}`] = normalized[key];
    }
  }

  await chrome.storage.local.set(changes);
}

export async function resetSettings(): Promise<void> {

  await chrome.storage.local.remove([
    STORAGE_VERSION,
    // Retired controls are never read, but Reset also removes old saved values.
    `${STORAGE_PREFIX}hideStickyHeader`,
    `${STORAGE_PREFIX}hideBirthdate`,
    `${STORAGE_PREFIX}trendsOnHome`,
    ...['lists', 'communities', 'jobs', 'topics', 'verifiedOrgs'].map(
      (id) => `${STORAGE_PREFIX}hideNav.${id}`,
    ),
    ...settingKeys.map((key) => `${STORAGE_PREFIX}${key}`),
  ]);
}

export function watchSettings(
  callback: (settings: Settings) => void,
  onError: (error: unknown) => void,
): () => void {

  let revision = 0;

  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {

    if (area !== 'local' || !Object.keys(changes).some((key) => key.startsWith(STORAGE_PREFIX))) {
      return;
    }

    const current = ++revision;

    void loadSettings()
      .then((settings) => {

        if (current === revision) {
          callback(settings);
        }
      })
      .catch(onError);
  };

  chrome.storage.onChanged.addListener(listener);

  return () => {

    revision++;

    chrome.storage.onChanged.removeListener(listener);
  };
}
