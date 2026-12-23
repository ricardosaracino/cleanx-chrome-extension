import type { Settings } from '../shared/settings.ts';
import { contentWidthTargets } from './content-width.ts';
import { mark, type Targets } from './effects.ts';
import type { PageContext } from './page-context.ts';
import { isHome, localLinkPath, localLinkUrl, queryAll, selectors } from './selectors.ts';
import { suggestionTargets } from './suggestions.ts';

const actions = [
  ['hideReplyCount', '[data-testid="reply"], [data-engagement-action="reply"]'],
  [
    'hideRepostCount',
    '[data-testid="retweet"], [data-testid="unretweet"], [data-engagement-action="repost"], [data-engagement-action="retweet"]',
  ],
  [
    'hideLikeCount',
    '[data-testid="like"], [data-testid="unlike"], [data-engagement-action="like"]',
  ],
  [
    'hideBookmarkCount',
    '[data-testid="bookmark"], [data-testid="removeBookmark"], [data-engagement-action="bookmark"]',
  ],
] as const;

function hideNumericText(container: Element, targets: Targets): void {

  const candidates = queryAll(
    container,
    '[data-testid="app-text-transition-container"], [data-count], span',
  );

  for (const candidate of candidates) {
    // Never hide the action button, icon, or its accessible name along with the count.
    if (candidate.querySelector('svg, button, a')) {
      continue;
    }

    const text = candidate.textContent?.trim() ?? '';

    if (/^[\p{N}][\p{N}\p{P}\p{Z}KkMmBb万億千]*$/u.test(text) && text.length < 24) {
      mark(targets, candidate);
    }
  }
}

function isTrends(section: Element): boolean {

  if (section.querySelector('section')) {
    return false;
  }

  if (
    section.matches(selectors.trends) ||
    /^(Trends for you|What’s happening|What's happening|Trending)$/i.test(
      section.querySelector('h2')?.textContent?.trim() ?? '',
    )
  ) {
    return true;
  }

  const links = queryAll(section, 'a[href]').map((link) => localLinkUrl(link));

  return (
    /^\/explore\/?$/.test(links.at(-1)?.pathname ?? '') &&
    links.some(
      (url) =>
        url && /^\/search\/?$/.test(url.pathname) && url.searchParams.get('src') === 'trend_click',
    )
  );
}

const nonPostActions =
  '[data-testid="tweetText"], .whitespace-pre-wrap, [data-testid="UserDescription"], [data-profile-bio], [data-testid="UserProfileHeader_Items"], p, blockquote, nav, [role="dialog"], [role="menu"], form, [contenteditable="true"]';

function boostButtonTargets(primary: Element, targets: Targets): void {

  for (const button of queryAll(primary, `:is(${selectors.posts}) :is(button, [role="button"])`)) {
    const label = button.getAttribute('aria-label') ?? button.textContent;

    if (
      label?.trim().toLowerCase() !== 'boost' ||
      button.closest(
        `${nonPostActions}, dialog, article article, [data-testid="quoteTweet"], [data-testid="card.wrapper"]`,
      )
    ) {
      continue;
    }

    // Boost has no test ID. Its row also contains the post's nested More button.
    const menu = button.parentElement?.querySelector(
      '[data-testid="caret"], [data-slot="xds-menu-trigger"]',
    );

    if (menu && !button.contains(menu)) {
      mark(targets, button);
    }
  }
}

function statisticKind(link: Element): string | null {

  return (
    /^\/[\w]{1,15}\/status\/\d+\/(likes|retweets(?:\/with_comments)?|quotes|analytics)\/?$/.exec(
      localLinkPath(link),
    )?.[1] ?? null
  );
}

function statisticTargets(primary: Element, settings: Settings, targets: Targets): void {

  for (const link of queryAll(primary, 'a[href*="/status/"]')) {
    if (link.closest(nonPostActions)) {
      continue;
    }

    const kind = statisticKind(link);

    if (
      (settings.hideLikeCount && kind === 'likes') ||
      (settings.hideRepostCount &&
        (kind === 'retweets' || kind === 'retweets/with_comments' || kind === 'quotes'))
    ) {
      mark(targets, link);
    }
  }
}

function viewCountTargets(document: Document, targets: Targets): void {

  for (const action of queryAll(
    document,
    `[data-engagement-action="analytics"], [data-engagement-action="views"],
      [role="group"] > [data-engagement-action="generic"],
      [role="group"] a[href*="/analytics"],
      :is(${selectors.posts}) :has(time) > a[href*="/analytics"]`,
  )) {
    if (action.closest(nonPostActions)) {
      continue;
    }

    if (
      action.matches('[data-engagement-action="generic"]') &&
      !action.querySelector(
        '[aria-label="View count" i], svg[data-icon="icon-bar-chart"], svg use[href="#icon-bar-chart"]',
      )
    ) {
      continue;
    }

    if (action.matches('a')) {
      if (statisticKind(action) !== 'analytics') {
        continue;
      }

      // Post details put views beside the timestamp, outside the action group.
      const separator = action.previousElementSibling;

      if (separator?.matches('[aria-hidden="true"]') && separator.textContent?.trim() === '·') {
        mark(targets, separator);
      }

      // Modern X wraps the analytics link in a flex item. Collapse that item
      // only when it contains no other action, so it cannot leave an empty gap.
      const parent = action.parentElement;

      if (
        parent?.matches('div') &&
        parent.parentElement?.matches('[role="group"]') &&
        parent.querySelectorAll('a, button, [role="button"], [role="link"]').length === 1
      ) {
        mark(targets, parent);

        continue;
      }
    }

    mark(targets, action);
  }
}

function homeTabRow(tablist: Element, primary: Element): Element {

  const horizontal = tablist.closest('[data-orientation="horizontal"]');

  if (
    horizontal &&
    primary.contains(horizontal) &&
    horizontal.closest('header, [data-page-header]')
  ) {
    return horizontal;
  }

  if (tablist.matches('[data-testid="ScrollSnap-List"]')) {
    const row = tablist.closest('nav[role="navigation"]')?.parentElement?.parentElement;

    if (
      row?.matches('div') &&
      row !== primary &&
      primary.contains(row) &&
      !row.querySelector('h1, h2, [role="heading"], [data-testid="TopNavBar"]')
    ) {
      return row;
    }
  }

  return tablist;
}

export function timelineTargets(
  document: Document,
  settings: Settings,
  targets: Targets,
  page: PageContext,
): void {

  const { primary, layoutAllowed } = page;

  const home = isHome(page.pathname);

  const minimal = settings.minimalLayout && layoutAllowed;

  if (primary) {
    contentWidthTargets(primary, settings, targets, page);

    if (
      layoutAllowed &&
      (minimal || settings.hideTimelineBorders || settings.timelineWidth !== null)
    ) {
      mark(targets, primary, 'primary');
    }

    if (layoutAllowed && (minimal || settings.hideTimelineBorders)) {
      mark(targets, primary.closest('div[class*="--x-main-column-width:"]'), 'frame');
    }

    if (minimal) {
      mark(
        targets,
        primary.matches('main') ? primary.parentElement : primary.closest('main'),
        'layout',
      );
      mark(
        targets,
        primary.matches('main')
          ? primary.closest('div[class*="sm:grid-cols-"]')
          : primary.parentElement,
        'columns',
      );
    }

    if (settings.hideTimelineTabs && home) {
      queryAll(primary, '[role="tablist"]')
        .filter((el) => !el.closest('article, [role="dialog"], [role="menu"], form'))
        .forEach((el) => mark(targets, homeTabRow(el, primary)));
    }

    if (settings.hidePostBorders) {
      queryAll(primary, selectors.posts).forEach((el) => mark(targets, el, 'post'));
      queryAll(primary, 'li[data-index] > *')
        .filter(
          (el) =>
            !el.closest('article, [role="dialog"], [role="menu"]') &&
            !!el.querySelector(selectors.posts),
        )
        .forEach((el) => mark(targets, el, 'post'));
      queryAll(
        primary,
        'section [role="separator"], section > div > div.border-b, [data-testid="cellInnerDiv"] > div[style*="border-bottom"]',
      )
        .filter((el) => !el.closest('article'))
        .forEach((el) => mark(targets, el, 'post-separator'));
    }

    if (settings.hideLikeCount || settings.hideRepostCount) {
      statisticTargets(primary, settings, targets);
    }

    if (settings.hideBoostButton) {
      boostButtonTargets(primary, targets);
    }
  }

  const needsSearch = minimal || settings.hideSearch || settings.transparentSearch;

  const sidebars =
    needsSearch || settings.hideTrends || settings.hideSuggestions
      ? queryAll(document, selectors.sidebar).filter(
          (sidebar) => !sidebar.closest(selectors.overlay),
        )
      : [];

  for (const sidebar of sidebars) {
    if (minimal) {
      mark(targets, sidebar, 'sidebar');
    }

    if (needsSearch) {
      const search = sidebar.querySelector(selectors.sidebarSearch);

      if (settings.hideSearch) {
        mark(targets, search);
      } else if (minimal) {
        mark(targets, search, 'float-search');
      }

      if (settings.transparentSearch) {
        mark(targets, search, 'search');
      }
    }

    if (settings.hideTrends || (minimal && home)) {
      const marker = settings.hideTrends ? 'hidden' : 'float-trends';

      queryAll(sidebar, 'section')
        .filter(isTrends)
        .forEach((el) => mark(targets, el, marker));
    }
  }

  if (settings.hideTrends) {
    queryAll(document, '[data-testid="trend"]').forEach((el) => mark(targets, el));
  }

  if (settings.hidePromoted) {
    // placementTracking also wraps ordinary videos. Only an enclosing promoted article identifies an ad.
    queryAll(
      document,
      '[data-testid="placementTracking"]:has(article), [data-promoted="true"], article[aria-label="Advertisement"], article[aria-label="Promoted post"]',
    ).forEach((el) => {

      const cell = el.closest('li[data-index], [data-testid="cellInnerDiv"]');

      mark(targets, cell ?? el, cell ? 'collapsed-ad' : 'hidden');
    });
    queryAll(document, selectors.promotedRow).forEach((row) => mark(targets, row, 'collapsed-ad'));
  }

  if (settings.hideSuggestions) {
    suggestionTargets(document, targets, page, sidebars);
  }

  for (const [key, selector] of actions) {
    if (settings[key]) {
      queryAll(document, selector).forEach((el) => hideNumericText(el, targets));
    }
  }

  if (settings.hideViewCount) {
    viewCountTargets(document, targets);
  }
}

export class HomeTimelineController {

  private attempted = false;

  private waiting: MutationObserver | null = null;

  private stopWaiting(): void {

    this.waiting?.disconnect();

    this.waiting = null;
  }

  reset(): void {

    this.stopWaiting();
    this.attempted = false;
  }

  finish(): void {

    this.stopWaiting();
    this.attempted = true;
  }

  reconcile(
    document: Document,
    primary: Element | null,
    following: boolean,
    onMount?: () => void,
  ): void {

    if (!isHome(location.pathname)) {
      this.reset();

      return;
    }

    if (this.attempted) {
      return;
    }

    if (!onMount && this.waiting) {
      this.stopWaiting();
    }

    const id = following ? 'FollowingTab' : 'ForYouTab';

    const label = following ? 'following' : 'foryou';

    const tab =
      primary &&
      queryAll(primary, '[role="tablist"] [role="tab"]').find((el) => {

        if (el.closest('article, [role="dialog"], [role="menu"], form')) {
          return false;
        }

        const name = (el.getAttribute('aria-label') ?? el.textContent ?? '')
          .replace(/\s+/g, '')
          .toLowerCase();

        return el.getAttribute('data-testid') === id || name === label || name === label + label;
      });

    if (!(tab instanceof HTMLElement)) {
      // With every visual effect off, the page-wide observer is disconnected.
      if (onMount && !this.waiting) {
        this.waiting = new MutationObserver(onMount);
        this.waiting.observe(document, { childList: true, subtree: true });
      }

      return;
    }

    this.finish();

    if (tab.getAttribute('aria-selected') !== 'true') {
      tab.click();
    }
  }
}
