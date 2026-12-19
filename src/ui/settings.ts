import {
  booleanSettings,
  defaultSettings,
  loadSettings,
  navigationItems,
  saveSettings,
  timelineWidthRange,
  watchSettings,
  type BooleanKey,
  type Settings,
} from '../shared/settings.ts';
import { switchDetails } from './details.ts';
import { icon } from './icons.ts';

type SwitchKey = BooleanKey | 'enabled' | 'showDetails';

type ChoiceKey = 'followingDefault' | 'profileDefaultPage' | 'navigationLabels';

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let settings = defaultSettings();
let pendingWrites: Promise<void> = Promise.resolve();

function row(key: BooleanKey): string {

  return `<div class="setting-row">
    <div>
      <label class="setting-label" for="${key}">${booleanSettings[key].label}</label>
      <small class="setting-detail" id="${key}-help">${switchDetails[key]}</small>
    </div>
    <input type="checkbox" role="switch" class="switch" id="${key}" data-setting="${key}" data-help="${key}-help">
  </div>`;
}

function group(title: string | null, ...keys: BooleanKey[]): string {

  const controls = keys.map(row).join('');

  if (!title) {
    return `<div class="setting-group">${controls}</div>`;
  }

  return `<fieldset class="setting-group"><legend>${title}</legend>${controls}</fieldset>`;
}

function section(id: string, title: string, content: string, cardClass = ''): string {

  const classes = cardClass ? `card ${cardClass}` : 'card';

  return `<section class="settings-section" aria-labelledby="heading-${id}"><h2 class="section-header" id="heading-${id}">${title}</h2><div class="${classes}">${content}</div></section>`;
}

function segments<Key extends ChoiceKey>(
  name: Key,
  label: string,
  description: string,
  choices: Record<`${Settings[Key]}`, string>,
): string {

  const options = Object.entries(choices).map(
    ([value, text]) =>
      `<label class="segment">
      <input type="radio" name="${name}" value="${value}">
      <span>${text}</span>
    </label>`,
  );

  return `<fieldset class="choice-group" data-help="${name}-help">
    <legend>${label}</legend>
    <small class="setting-detail" id="${name}-help">${description}</small>
    <div class="segments">${options.join('')}</div>
  </fieldset>`;
}

function render(): void {

  const { min, max, step } = timelineWidthRange;

  const width = `<div class="width-control">
    <div class="width-heading">
      <label for="timelineWidth">Timeline width</label>
      <output class="width-value" id="width-value" for="timelineWidth">${min}px</output>
    </div>
    <small class="setting-detail" id="timelineWidth-help">Adjust the width of the feed in ${step} px steps.</small>
    <input type="range" id="timelineWidth" min="${min}" max="${max}" step="${step}" value="${min}" data-help="timelineWidth-help width-help" aria-describedby="width-help">
    <div class="range-labels" id="width-help"><span>${min} px</span><span>${max} px</span></div>
  </div>`;

  const nav = navigationItems
    .map(
      (item) =>
        `<button class="nav-toggle" data-navigation="${item.id}" aria-label="${item.label}" aria-pressed="true">
          <span class="nav-glyph">${icon(item.icon)}</span>
          <span class="nav-label">${item.label}</span>
        </button>`,
    )
    .join('');

  const timeline = segments(
    'followingDefault',
    'Default timeline',
    'Choose which feed opens on Home.',
    {
      false: 'For You',
      true: 'Following',
    },
  );

  const profilePage = segments(
    'profileDefaultPage',
    'Default profile tab',
    'Choose which tab opens when you visit a profile.',
    {
      default: 'Posts',
      all: 'Posts All',
      media: 'Media',
      photos: 'Photos',
    },
  );

  const labels = segments(
    'navigationLabels',
    'Navigation style',
    'Choose when labels appear beside navigation icons.',
    {
      default: 'Default',
      hover: 'On hover',
      never: 'Icons only',
    },
  );

  find('sections').innerHTML =
    section(
      'timeline',
      'General / Timeline',
      width + group(null, 'minimalLayout', 'openSans') + timeline + profilePage,
    ) +
    section(
      'navigation',
      'Navigation',
      `<div class="nav-heading" id="navigation-title">Show navigation items</div>
      <small class="setting-detail" id="navigation-help">Select the shortcuts to show in the sidebar and More menu.</small>
      <div class="nav-grid" role="group" aria-labelledby="navigation-title" data-help="navigation-help">${nav}</div>
      <div class="nav-options">${labels}${group(null, 'centerNavigation', 'hideLogo', 'hideMore', 'hideAccountButton')}</div>`,
      'nav-card',
    ) +
    section(
      'interface',
      'Interface',
      group('Badges and recommendations', 'hideUnreadBadge', 'hideTrends', 'hideSuggestions') +
        group('Timeline', 'hideTimelineTabs', 'hideTimelineBorders', 'hidePostBorders') +
        group('Grok', 'hideGrokDrawer', 'hideGrokSummaries') +
        group(
          'Controls and notifications',
          'hideSearch',
          'transparentSearch',
          'hidePostButton',
          'transparentPostButton',
          'hideTitleNotifications',
        ),
    ) +
    section(
      'distractions',
      'Posts',
      group(
        'Post counts',
        'hideViewCount',
        'hideReplyCount',
        'hideRepostCount',
        'hideLikeCount',
        'hideBookmarkCount',
      ) + group('Promotions', 'hidePromoted', 'hideBoostButton'),
    ) +
    section(
      'profile',
      'Profiles',
      group(
        'Account details',
        'hideVerificationBanner',
        'hideProfileHandle',
        'hideParodyLabel',
        'hideBio',
        'hideProfessionalCategory',
        'hideLocation',
        'hideWebsite',
      ) +
        group('Dates', 'hideProfileBirthdate', 'hideProfileJoinDate') +
        group('Connections', 'hideFollowCount', 'hideAffiliates', 'hideMutualFollowers'),
      'profile-details',
    );

  find('version').textContent = `v${chrome.runtime.getManifest().version}`;
}

function syncUI(): void {

  find('settings-status').textContent = '';

  if (document.body.classList.contains('show-details') !== settings.showDetails) {
    document.body.classList.toggle('show-details', settings.showDetails);

    for (const control of document.querySelectorAll<HTMLElement>('[data-help]')) {
      if (settings.showDetails) {
        control.setAttribute('aria-describedby', control.dataset.help!);
      } else {
        control.removeAttribute('aria-describedby');
      }
    }

    if (!settings.showDetails) {
      find('timelineWidth').setAttribute('aria-describedby', 'width-help');
    }
  }

  for (const input of document.querySelectorAll<HTMLInputElement>('[data-setting]')) {
    const key = input.dataset.setting as SwitchKey;

    input.checked = settings[key];
  }

  find<HTMLInputElement>('transparentSearch').disabled = settings.hideSearch;

  find<HTMLInputElement>('transparentPostButton').disabled = settings.hidePostButton;

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-navigation]')) {
    button.setAttribute(
      'aria-pressed',
      String(!settings[`hideNav.${button.dataset.navigation}` as keyof Settings]),
    );
  }

  find<HTMLInputElement>('timelineWidth').value = String(
    settings.timelineWidth ?? timelineWidthRange.min,
  );

  find('width-value').textContent = `${settings.timelineWidth ?? timelineWidthRange.min}px`;

  for (const input of document.querySelectorAll<HTMLInputElement>('.segment input')) {
    input.checked = input.value === String(settings[input.name as ChoiceKey]);
  }
}

function reportLoadError(): void {

  find('settings-status').textContent =
    'Settings couldn’t load. Reload the extension and reopen this page.';
}

function update(patch: Partial<Omit<Settings, 'version'>>): void {

  settings = { ...settings, ...patch };

  syncUI();

  pendingWrites = pendingWrites
    .then(() => saveSettings(patch))
    .catch(async () => {

      settings = await loadSettings();

      syncUI();

      find('settings-status').textContent = 'Couldn’t save. Reopen settings and try again.';
    })
    .catch(reportLoadError);
}

async function init(): Promise<void> {

  if (document.body.dataset.surface === 'popup') {
    const closeButton = find<HTMLButtonElement>('close-popup');

    closeButton.hidden = false;
    closeButton.addEventListener('click', async () => {

      await pendingWrites;

      window.close();
    });
  }

  render();

  settings = await loadSettings();

  syncUI();

  find<HTMLInputElement>('enabled').disabled = false;

  find<HTMLInputElement>('showDetails').disabled = false;

  find('sections').setAttribute('aria-busy', 'false');

  watchSettings((next) => {

    settings = next;

    syncUI();
  }, reportLoadError);

  for (const input of document.querySelectorAll<HTMLInputElement>('[data-setting]')) {
    const key = input.dataset.setting as SwitchKey;

    input.addEventListener('change', () => update({ [key]: input.checked }));
  }

  document.querySelectorAll<HTMLButtonElement>('[data-navigation]').forEach((button) =>
    button.addEventListener('click', () => {

      const key =
        `hideNav.${button.dataset.navigation}` as `hideNav.${(typeof navigationItems)[number]['id']}`;

      update({ [key]: !settings[key] });
    }),
  );

  find<HTMLInputElement>('timelineWidth').addEventListener('input', (event) => {

    find('width-value').textContent = `${(event.target as HTMLInputElement).value}px`;
  });

  find('timelineWidth').addEventListener('change', (event) =>
    update({ timelineWidth: Number((event.target as HTMLInputElement).value) }),
  );

  for (const input of document.querySelectorAll<HTMLInputElement>('.segment input')) {
    input.addEventListener('change', () => {

      const value = input.name === 'followingDefault' ? input.value === 'true' : input.value;

      update({ [input.name]: value });
    });
  }
}

void init().catch(reportLoadError);
