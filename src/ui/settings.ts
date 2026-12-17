import {
  booleanSettings,
  countChanges,
  defaultSettings,
  loadSettings,
  navigationItems,
  resetSettings,
  saveSettings,
  timelineWidthRange,
  watchSettings,
  type BooleanKey,
  type BooleanSetting,
  type LabelMode,
  type ProfileDefaultPage,
  type Settings,
} from '../shared/settings.ts';
import { icon } from './icons.ts';

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let settings = defaultSettings();
let pendingWrites: Promise<void> = Promise.resolve();

function row(key: BooleanKey): string {

  const spec: BooleanSetting = booleanSettings[key];

  return `<div class="setting-row"><div class="setting-copy"><label class="setting-label" for="${key}">${spec.label}</label>${spec.description ? `<span class="setting-description" id="${key}-help">${spec.description}</span>` : ''}</div><input type="checkbox" role="switch" class="switch" id="${key}" data-setting="${key}" ${spec.description ? `aria-describedby="${key}-help"` : ''}></div>`;
}

function rows(...keys: BooleanKey[]): string {

  return keys.map(row).join('');
}

function section(id: string, title: string, content: string, cardClass = ''): string {

  const classes = cardClass ? `card ${cardClass}` : 'card';

  return `<section class="settings-section" aria-labelledby="heading-${id}"><h2 class="section-header" id="heading-${id}">${title}</h2><div class="${classes}">${content}</div></section>`;
}

function render(): void {

  const { min, max, step } = timelineWidthRange;

  const width = `<div class="width-control"><div class="width-heading"><label for="timelineWidth">Timeline width</label><output class="width-value" id="width-value" for="timelineWidth">Default</output><button class="default-button" id="width-default" aria-label="Restore default timeline width">Default</button></div><input type="range" id="timelineWidth" min="${min}" max="${max}" step="${step}" value="${min}" aria-describedby="width-help"><div class="range-labels" id="width-help"><span>${min} px</span><span>${max} px</span></div></div>`;

  const nav = navigationItems
    .map(
      (item) =>
        `<button class="nav-toggle" data-navigation="${item.id}" aria-label="Hide ${item.label}" aria-pressed="false" title="Hide ${item.label}"><span class="nav-glyph">${icon(item.icon)}</span><span class="nav-label">${item.label}</span></button>`,
    )
    .join('');

  const labels = `<div class="label-mode"><fieldset><legend>Navigation labels</legend><div class="segments">${Object.entries(
    { default: 'Default', always: 'Labels', hover: 'On hover', never: 'Icons' },
  )
    .map(
      ([value, label]) =>
        `<label class="segment"><input type="radio" name="navigationLabels" value="${value}"><span>${label}</span></label>`,
    )
    .join('')}</div></fieldset></div>`;

  const profilePage = `<div class="label-mode profile-default"><fieldset><legend>Default profile page</legend><div class="segments">${Object.entries(
    { default: 'Default', all: 'Posts All', photos: 'Photos' },
  )
    .map(
      ([value, label]) =>
        `<label class="segment"><input type="radio" name="profileDefaultPage" value="${value}"><span>${label}</span></label>`,
    )
    .join('')}</div></fieldset></div>`;

  find('sections').innerHTML =
    section(
      'timeline',
      `${icon('sliders')}Timeline`,
      width + rows('minimalLayout', 'followingDefault', 'hideTrends', 'trendsOnHome'),
    ) +
    section(
      'distractions',
      'Distractions',
      rows(
        'hideViewCount',
        'hideReplyCount',
        'hideRepostCount',
        'hideLikeCount',
        'hideBookmarkCount',
        'hidePromoted',
        'hideBoostButton',
        'hideSuggestions',
        'hideTimelineTabs',
        'hideTimelineBorders',
        'hidePostBorders',
      ),
    ) +
    section(
      'navigation',
      'Navigation',
      `<p class="nav-help">Select the items you’d like to hide.</p><div class="nav-grid">${nav}</div><div class="nav-options">${rows('hideLogo', 'hideAccountButton', 'hideMore')}${labels}${rows('centerNavigation', 'hideUnreadBadge', 'hideGrokDrawer')}</div>`,
      'nav-card',
    ) +
    section(
      'interface',
      'Interface',
      rows(
        'openSans',
        'hideGrokSummaries',
        'hideSearch',
        'transparentSearch',
        'hidePostButton',
        'hideTitleNotifications',
      ),
    ) +
    section(
      'profile',
      'Profile',
      profilePage +
        rows(
          'hideVerificationBanner',
          'hideBio',
          'hideProfessionalCategory',
          'hideLocation',
          'hideWebsite',
          'hideFollowCount',
          'hideAffiliates',
          'hideMutualFollowers',
        ),
      'profile-details',
    );

  find('open-options').innerHTML = icon('arrow');

  find('welcome-icon').innerHTML = icon('spark');

  find('version').textContent = `v${chrome.runtime.getManifest().version}`;
}

function syncUI(): void {

  find<HTMLInputElement>('enabled').checked = settings.enabled;

  find('status-dot').classList.toggle('paused', !settings.enabled);

  const count = countChanges(settings);

  find('master-description').textContent = settings.enabled
    ? `${count} customization${count === 1 ? '' : 's'} enabled`
    : 'Paused. Your choices are saved.';

  find('welcome').hidden = count !== 0;

  for (const input of document.querySelectorAll<HTMLInputElement>('[data-setting]')) {
    input.checked = settings[input.dataset.setting as BooleanKey];
  }

  find<HTMLInputElement>('trendsOnHome').disabled = !settings.minimalLayout || settings.hideTrends;

  find<HTMLInputElement>('transparentSearch').disabled = settings.hideSearch;

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-navigation]')) {
    button.setAttribute(
      'aria-pressed',
      String(settings[`hideNav.${button.dataset.navigation}` as keyof Settings]),
    );
  }

  find<HTMLInputElement>('timelineWidth').value = String(
    settings.timelineWidth ?? timelineWidthRange.min,
  );

  find('width-value').textContent =
    settings.timelineWidth === null ? 'Default' : `${settings.timelineWidth}px`;

  for (const input of document.querySelectorAll<HTMLInputElement>('[name=navigationLabels]')) {
    input.checked = input.value === settings.navigationLabels;
  }

  for (const input of document.querySelectorAll<HTMLInputElement>('[name=profileDefaultPage]')) {
    input.checked = input.value === settings.profileDefaultPage;
  }
}

function status(message: string, isError = false): void {

  find('save-status').textContent = message;

  find('save-status').classList.toggle('error', isError);
}

function reportError(): void {

  status('Couldn’t save. Reopen settings and try again.', true);
}

function update(patch: Partial<Omit<Settings, 'version'>>): void {

  settings = { ...settings, ...patch };

  syncUI();

  status('Saving…');

  pendingWrites = pendingWrites
    .then(async () => {

      await saveSettings(patch);

      status('Saved · Changes apply automatically');
    })
    .catch(async () => {

      reportError();

      try {

        settings = await loadSettings();
        syncUI();

      } catch {
        /* Keep the error visible. */
      }
    });
}

async function init(): Promise<void> {

  render();

  settings = await loadSettings();

  syncUI();

  find<HTMLInputElement>('enabled').disabled = false;

  find<HTMLButtonElement>('reset').disabled = false;

  find('sections').setAttribute('aria-busy', 'false');

  watchSettings((next) => {

    settings = next;

    syncUI();
  }, reportError);

  find('enabled').addEventListener('change', (event) =>
    update({ enabled: (event.target as HTMLInputElement).checked }),
  );

  document
    .querySelectorAll<HTMLInputElement>('[data-setting]')
    .forEach((input) =>
      input.addEventListener('change', () => update({ [input.dataset.setting!]: input.checked })),
    );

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

  find('width-default').addEventListener('click', () => update({ timelineWidth: null }));

  document
    .querySelectorAll<HTMLInputElement>('[name=navigationLabels]')
    .forEach((input) =>
      input.addEventListener('change', () =>
        update({ navigationLabels: input.value as LabelMode }),
      ),
    );

  document
    .querySelectorAll<HTMLInputElement>('[name=profileDefaultPage]')
    .forEach((input) =>
      input.addEventListener('change', () =>
        update({ profileDefaultPage: input.value as ProfileDefaultPage }),
      ),
    );

  find('reset').addEventListener('click', () => {

    pendingWrites = pendingWrites
      .then(async () => {

        await resetSettings();

        settings = defaultSettings();

        syncUI();

        status('Defaults restored · No customizations enabled');
      })
      .catch(reportError);
  });

  find('open-options').addEventListener('click', () => {

    void chrome.runtime.openOptionsPage().catch(reportError);
  });
}

void init().catch(() => {

  status('Settings couldn’t load. Reload the extension and reopen this page.', true);
});
