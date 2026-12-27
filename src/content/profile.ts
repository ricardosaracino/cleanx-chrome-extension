import type { Settings } from '../shared/settings.ts';
import { mark, type Targets } from './effects.ts';
import type { PageContext } from './page-context.ts';
import {
  isProfileContent,
  isProfilePath,
  localLinkPath,
  profileScopes,
  profileToolbar,
  queryAll,
  selectors,
} from './selectors.ts';

const protectedContent =
  'article, [data-testid="tweet"], [data-testid="UserCell"], form, [contenteditable="true"]';

function safe(element: Element, scope: Element): boolean {

  if (element.closest('form, [contenteditable="true"]')) {
    return false;
  }

  const protectedParent = element.closest(protectedContent);

  return !protectedParent || !scope.contains(protectedParent);
}

const wrappers = 'div, span, section, p';

const bio =
  '[data-testid="UserDescription"], [data-profile-bio], div.whitespace-pre-wrap[dir="auto"]';

const bioTranslation =
  '[data-testid="UserDescriptionTranslation"], [data-testid="UserDescriptionTranslate"], [data-profile-bio-translation]';

const dateIconExcluded = `${bio}, ${bioTranslation}, [data-testid="UserUrl"], [data-profile-field="website"], button, [role="button"]`;

const outsideProfile = `${protectedContent}, ${bio}, ${bioTranslation}, ${selectors.hoverCards}, ${selectors.overlay}, [role="tooltip"], [data-slot^="xds-popover-"]`;

const headerExcluded = `${outsideProfile}, [data-testid="UserName"], [data-testid="UserProfileHeader_Items"]`;

const website =
  '[data-testid="UserUrl"], [data-profile-field="website"], :is(div, span):has(> svg[data-icon="icon-link"])';

const verificationActions = 'a[href], button, [role="button"]';

const visitorUpsell = '[data-testid="verified_profile_visitor_upsell"]';

const parodyMask = 'img[src*="/parody-mask."], [style*="/parody-mask."]';

const identityExcluded = `${bio}, ${bioTranslation}, ${visitorUpsell}, [data-testid="UserProfileHeader_Items"], button, [role="button"]`;

function isHandle(element: Element): boolean {

  return (
    /^@\w{1,15}$/.test(element.textContent?.trim() ?? '') &&
    !element.closest(identityExcluded) &&
    !element.querySelector('svg, img, button, [role="button"]')
  );
}

const profileCount =
  /^\p{N}[\p{N},.\s’'\u066b\u066c]*[kmb]?\s+(?:posts?|tweets?|photos?(?:\s*(?:&|and)\s*videos?)?|videos?|media|replies|reposts?|likes?|articles?|highlights?)$/iu;

function hideHeaderCount(primary: Element, targets: Targets): void {

  // Classic X puts the count after the heading. The redesigned toolbar uses
  // two plain rows, with the display name and its badges in the first row.
  const subtitles = queryAll(
    primary,
    `${profileToolbar(':scope')} :is(h1, h2, div, span) + :is(div, span, p)`,
  );

  const excluded = `${headerExcluded}, ${selectors.modernProfile}, [data-testid="profile-header"], [role="tablist"], [role="feed"], aside, nav, a, button, [role="button"], [role="heading"]`;

  for (const subtitle of subtitles) {
    if (
      profileCount.test(subtitle.textContent?.trim() ?? '') &&
      subtitle.previousElementSibling?.textContent?.trim() &&
      !subtitle.closest(excluded) &&
      !subtitle.querySelector('a, button, [role="button"], svg, img')
    ) {
      mark(targets, subtitle);
    }
  }
}

const nameBadge =
  '[aria-label^="Verified" i], [data-testid^="icon-verified"], [data-icon*="verified"]';

function hideNameRow(title: Element, hide: (field: Element) => void): void {

  if (
    title.closest(
      `${outsideProfile}, ${identityExcluded}, .sticky, [data-page-header], [data-testid="TopNavBar"], aside, [role="feed"]`,
    )
  ) {
    return;
  }

  hide(title);

  // Some headers put the checkmark and affiliation icon beside the name.
  const badge = title.nextElementSibling;

  if (
    badge &&
    (badge.matches(nameBadge) || badge.querySelector(nameBadge)) &&
    !badge.querySelector(
      '[data-testid="userFollowIndicator"], [data-testid$="-follow"], [data-testid$="-unfollow"]',
    ) &&
    !badge.textContent?.includes('@')
  ) {
    hide(badge);
  }
}

function headingHandle(title: Element, scope: Element): Element | null {

  const next = title.nextElementSibling;

  if (next?.matches('div, span, a') && isHandle(next)) {
    return next;
  }

  // Redesigned profiles wrap the heading and badges in one span, then put
  // the handle beside the follow indicator in the next span.
  const row = title.parentElement;

  if (row === scope || !row?.matches('span')) {
    return null;
  }

  const handle = row.nextElementSibling?.querySelector('[dir="ltr"]');

  return handle && isHandle(handle) ? handle : null;
}

function controlLabel(element: Element): string {

  return (element.getAttribute('aria-label') ?? element.textContent ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

function bannerDecoration(node: Node): boolean {

  if (node.nodeType === Node.TEXT_NODE) {
    return !node.textContent?.trim();
  }

  if (!(node instanceof Element)) {
    return true;
  }

  if (node.matches('button, [role="button"]')) {
    return /^(close|dismiss)(?: (?:this )?(?:banner|message))?$/i.test(controlLabel(node));
  }

  return node.matches(wrappers) && [...node.childNodes].every(bannerDecoration);
}

function profileHeaderCards(primary: Element, scopes: Element[], settings: Settings): Element[] {

  const headers = scopes.filter(
    (scope) => primary.contains(scope) && !scope.closest(headerExcluded),
  );

  const tabs =
    headers.length &&
    queryAll(primary, '[role="tablist"]').find((element) => !element.closest(headerExcluded));

  const before = (first: Element, second: Element) =>
    !!(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

  // Classic X can place cards after the profile details but before the tabs.
  const inHeader = (element: Element) =>
    headers.some(
      (header) =>
        header.contains(element) || (tabs && before(header, element) && before(element, tabs)),
    );

  const cards = settings.hideVerificationBanner
    ? verificationBanners(primary, headers, inHeader)
    : [];

  if (settings.hideProfileCommunities && headers.length) {
    const excluded = `${headerExcluded}, ${website}, [role="tablist"], [role="feed"], aside, nav`;

    // The localized heading and preview are siblings inside one community link.
    for (const link of queryAll(primary, 'a[href*="/i/communities/"]')) {
      if (
        link.childElementCount >= 2 &&
        /^\/i\/communities\/\d+\/?$/.test(localLinkPath(link)) &&
        !link.closest(excluded) &&
        inHeader(link)
      ) {
        cards.push(link);
      }
    }
  }

  return cards;
}

function verificationBanners(
  primary: Element,
  headers: Element[],
  inHeader: (element: Element) => boolean,
): Element[] {

  // The native ID identifies the whole card, including its unlabeled close
  // button, even before profile metadata or the banner's contents hydrate.
  const banners = new Set(
    queryAll(primary, visitorUpsell).filter(
      (card) => !card.closest(`${headerExcluded}, [role="tablist"]`),
    ),
  );

  if (!headers.length) {
    return [...banners];
  }

  for (const heading of queryAll(primary, 'h1, h2, h3, [role="heading"], div, span, p, strong')) {
    if (
      !/^you aren['’]t verified yet$/i.test(
        (heading.textContent ?? '').trim().replace(/\s+/g, ' '),
      ) ||
      heading.closest(
        `${visitorUpsell}, ${headerExcluded}, ${verificationActions}, [role="tablist"]`,
      ) ||
      !inHeader(heading)
    ) {
      continue;
    }

    // A rollout may place the callout inside the profile header or between the
    // header and its tabs. Never climb into a wrapper containing profile details.
    for (
      let card = heading.parentElement;
      card && card !== primary && card.matches(wrappers);
      card = card.parentElement
    ) {
      if (
        card.querySelector(`${headerExcluded}, [role="tablist"]`) ||
        headers.some((header) => card!.contains(header))
      ) {
        break;
      }

      if (
        !queryAll(card, verificationActions).some(
          (action) =>
            /^get verified$/i.test(controlLabel(action)) &&
            (!action.hasAttribute('href') || !!localLinkPath(action)),
        )
      ) {
        continue;
      }

      // The dismiss control can be a sibling of the title/body/action wrapper.
      while (
        card.parentElement &&
        card.parentElement !== primary &&
        card.parentElement.matches(wrappers) &&
        !headers.includes(card.parentElement) &&
        [...card.parentElement.childNodes].every((node) => node === card || bannerDecoration(node))
      ) {
        card = card.parentElement;
      }

      banners.add(card);

      break;
    }
  }

  return [...banners];
}

function isEmptyFollowMessage(element: Element): boolean {

  return /^not followed by anyone you['’]re following$/i.test(
    (element.textContent ?? '').trim().replace(/\s+/g, ' '),
  );
}

function emptyFollowMessages(scope: Element): Element[] {

  const excluded = `${bio}, ${bioTranslation}, a, button, [role="button"], [role="link"], [role="menuitem"]`;

  const messages = queryAll(scope, wrappers).filter(
    (element) =>
      safe(element, scope) &&
      !element.closest(excluded) &&
      !element.querySelector(`${excluded}, ${protectedContent}`) &&
      isEmptyFollowMessage(element),
  );

  // Mark only the message itself; compactWrappers handles its empty ancestors.
  return messages.filter(
    (element) => !messages.some((other) => other !== element && element.contains(other)),
  );
}

function profileBios(scope: Element): Element[] {

  const fields = queryAll(scope, bio).filter((field) => safe(field, scope));

  if (fields.length || !scope.matches(`${selectors.hoverCards}, ${selectors.profilePopovers}`)) {
    return fields;
  }

  // Some cards render the bio as plain rich text below the account links.
  const name = '[data-testid="UserName"], [data-testid="User-Name"]';

  const identity = queryAll(scope, `${name}, a[href], div[dir="ltr"], span`).find(
    (el) => (el.matches(name) || isHandle(el)) && safe(el, scope),
  );

  if (!identity) {
    return [];
  }

  const excluded = `${identityExcluded}, a, [role="link"], [role="heading"], [role="status"], [data-profile-field], [data-testid^="User"], [data-testid="userFollowIndicator"], [data-testid="tweetText"]`;

  const candidates = queryAll(
    scope,
    'div[dir="auto"], p[dir="auto"], span.whitespace-pre-wrap',
  ).filter(
    (el) =>
      identity.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING &&
      !identity.contains(el) &&
      safe(el, scope) &&
      !el.closest(excluded) &&
      !el.querySelector(
        `${protectedContent}, button, [role="button"], svg, [data-testid^="User"]`,
      ) &&
      el.textContent?.trim() &&
      !isEmptyFollowMessage(el),
  );

  // Classic cards clip the description inline. An account label can precede it.
  const clipped = candidates.find(
    (el) => el instanceof HTMLElement && el.style.overflow === 'hidden',
  );

  if (clipped) {
    return [clipped];
  }

  return candidates.length === 1 ? candidates : [];
}

function translationControl(element: Element): boolean {

  if (
    element.matches('a[href]:not([role="button"])') &&
    !['', '#'].includes(element.getAttribute('href')!)
  ) {
    return false;
  }

  return (
    element.matches('button, [role="button"], a') &&
    /^(show translation|translate bio|show original|view original)$/i.test(controlLabel(element))
  );
}

// Only inspect adjacent bio branches; identical labels in posts or other profile
// fields are not translation controls for this biography.
function bioTranslations(field: Element, scope: Element): Element[] {

  const translations: Element[] = [];

  let branch = field;

  while (
    branch.parentElement &&
    branch.parentElement !== scope &&
    branch.parentElement.matches(wrappers) &&
    [...branch.parentElement.childNodes].every(
      (node) =>
        node === branch ||
        node.nodeType === Node.COMMENT_NODE ||
        (node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()),
    )
  ) {
    branch = branch.parentElement;
  }

  const adjacent = branch.nextElementSibling;

  if (adjacent) {
    for (const control of [adjacent, ...queryAll(adjacent, 'button, [role="button"], a')]) {
      if (translationControl(control) && safe(control, scope)) {
        translations.push(control);
        // A translated bio may share this dedicated block with its switch.
        translations.push(...queryAll(adjacent, `${bio}, ${bioTranslation}`));
      }
    }
  }

  return translations;
}

function mutualDecoration(node: Node): boolean {

  if (node.nodeType === Node.TEXT_NODE) {
    return !node.textContent?.trim();
  }

  if (!(node instanceof Element)) {
    return true;
  }

  if (node.matches(selectors.avatar)) {
    return true;
  }

  return (
    node.matches(`${wrappers}, a`) &&
    !node.matches('[role="button"], [role="link"], [role="menuitem"]') &&
    !node.matches('a:not(:has(img, .x-avatar, [data-slot="xds-avatar"]))') &&
    [...node.childNodes].every(mutualDecoration)
  );
}

function mutualBlock(field: Element, scope: Element): Element {

  let block = field;

  while (
    block.parentElement &&
    block.parentElement !== scope &&
    block.parentElement.matches(wrappers) &&
    [...block.parentElement.childNodes].every((node) => node === block || mutualDecoration(node))
  ) {
    block = block.parentElement;
  }

  return block;
}

function emptyAfterHiding(node: Node, targets: Targets): boolean {

  if (node.nodeType === Node.TEXT_NODE) {
    return !node.textContent?.trim();
  }

  if (!(node instanceof Element)) {
    return true;
  }

  if (targets.get(node)?.has('data-cleanx-hidden')) {
    return true;
  }

  return (
    node.matches(wrappers) &&
    !node.matches(
      '[role="button"], [role="link"], [role="menuitem"], [role="img"], .x-avatar, [data-slot="xds-avatar"]',
    ) &&
    [...node.childNodes].every((child) => emptyAfterHiding(child, targets))
  );
}

function compactWrappers(scope: Element, fields: Element[], targets: Targets): void {

  // Use intended targets, not computed display from the previous pass, so toggling
  // a field back on cannot leave a shared row hidden or trigger an observer loop.
  for (const field of fields) {
    for (
      let parent = field.parentElement;
      parent &&
      parent !== scope &&
      scope.contains(parent) &&
      parent.matches(wrappers) &&
      emptyAfterHiding(parent, targets);
      parent = parent.parentElement
    ) {
      mark(targets, parent);
    }
  }
}

const profileDetailKeys = [
  'hideProfileHandle',
  'hideParodyLabel',
  'hideBio',
  'hideProfessionalCategory',
  'hideLocation',
  'hideWebsite',
  'hideProfileBirthdate',
  'hideProfileJoinDate',
  'hideMutualFollowers',
  'hideFollowCount',
  'hideAffiliates',
] as const;

export function profileTargets(
  document: Document,
  settings: Settings,
  targets: Targets,
  page: PageContext,
): void {

  const { primary, pathname } = page;

  const hideCards = settings.hideVerificationBanner || settings.hideProfileCommunities;

  const fullProfile =
    (hideCards || settings.hideProfileName || settings.hideProfileHeaderCount) &&
    primary &&
    isProfileContent(pathname);

  if (settings.hideProfileHeaderCount && fullProfile) {
    hideHeaderCount(primary, targets);
  }

  const hideName = settings.hideProfileName && fullProfile;

  const hideDetails = hideName || profileDetailKeys.some((key) => settings[key]);

  if (!hideDetails && !(hideCards && fullProfile)) {
    return;
  }

  const scopes = profileScopes(document, isProfilePath(pathname) ? primary : null);

  if (hideCards && fullProfile) {
    const cards = profileHeaderCards(primary, scopes, settings);

    cards.forEach((card) => mark(targets, card));
    compactWrappers(primary, cards, targets);

    if (!hideDetails) {
      return;
    }
  }

  for (const scope of scopes) {
    const fields: Element[] = [];

    const hideElement = (element: Element | null) => {

      if (element && safe(element, scope)) {
        mark(targets, element);
        fields.push(element);
      }
    };

    const hide = (selector: string) => queryAll(scope, selector).forEach(hideElement);

    const hideProfileName = hideName && primary.contains(scope) && !scope.closest(outsideProfile);

    if (hideProfileName || settings.hideProfileHandle) {
      for (const name of queryAll(scope, '[data-testid="UserName"]')) {
        // The first name field can itself look like @text while the handle is loading.
        const displayName = name.querySelector('div[dir], span, img');

        const handle = queryAll(name, 'div, span, a').reverse().find(isHandle);

        if (hideProfileName && displayName && (!handle || !displayName.contains(handle))) {
          hideNameRow(displayName, hideElement);
        }

        if (settings.hideProfileHandle && handle && !displayName?.contains(handle)) {
          hideElement(handle);
        }
      }

      for (const title of queryAll(scope, 'h1, [role="heading"]')) {
        const handle = headingHandle(title, scope);

        if (
          hideProfileName &&
          (title.matches('h1, [aria-level="1"]') || handle) &&
          scope.matches(`${selectors.modernProfile}, [data-testid="profile-header"]`)
        ) {
          hideNameRow(title, hideElement);
        }

        if (settings.hideProfileHandle && handle) {
          hideElement(handle);
        }
      }
    }

    if (settings.hideParodyLabel) {
      // X nests the mask in a separate branch beside the localized label.
      for (const label of queryAll(
        scope,
        `:is(${parodyMask}, :has(${parodyMask})) + :is(div[dir], span)`,
      )) {
        const icon = label.previousElementSibling!;

        if (!icon.textContent?.trim() && !label.closest(identityExcluded)) {
          hideElement(icon);
          hideElement(label);
        }
      }
    }

    if (settings.hideBio) {
      for (const field of profileBios(scope)) {
        hideElement(field);
        bioTranslations(field, scope).forEach(hideElement);
      }

      hide(bioTranslation);
    }

    if (settings.hideProfessionalCategory) {
      hide(
        '[data-testid="UserProfessionalCategory"], [data-profile-field="professional-category"]',
      );
    }

    if (settings.hideLocation) {
      hide('[data-testid="UserLocation"], [data-profile-field="location"]');
      queryAll(
        scope,
        'svg:is([data-icon="icon-location"], [data-icon="icon-location-pin"], [data-icon="icon-pin"], [data-icon="icon-map-pin"])',
      ).forEach((svg) => {

        if (safe(svg, scope)) {
          hideElement(svg.parentElement);
        }
      });
    }

    if (settings.hideWebsite) {
      hide('[data-testid="UserUrl"], [data-profile-field="website"]');
      queryAll(scope, 'svg[data-icon="icon-link"]').forEach((svg) => {

        if (safe(svg, scope) && svg.parentElement?.querySelector('a[href]')) {
          hideElement(svg.parentElement);
        }
      });
    }

    if (settings.hideProfileBirthdate) {
      hide('[data-testid="UserBirthdate"], [data-profile-field="birthdate"]');

      for (const icon of queryAll(scope, 'svg[data-icon="icon-birthday"]')) {
        if (!icon.closest(dateIconExcluded) && icon.parentElement !== scope) {
          hideElement(icon.parentElement);
        }
      }
    }

    if (settings.hideProfileJoinDate) {
      hide('[data-testid="UserJoinDate"], [data-profile-field="join-date"]');

      // A calendar alone can also represent an event. The profile date links to About.
      for (const icon of queryAll(scope, 'svg[data-icon="icon-calendar"]')) {
        const field = icon.parentElement;

        const link = field?.matches('a') ? field : field?.querySelector(':scope > a[href]');

        if (
          field !== scope &&
          link &&
          /^\/\w{1,15}\/about\/?$/.test(localLinkPath(link)) &&
          !icon.closest(dateIconExcluded)
        ) {
          hideElement(field);
        }
      }
    }

    if (settings.hideMutualFollowers) {
      queryAll(
        scope,
        'a[href*="/followers_you_follow"], [data-testid="UserFollowersYouKnow"], [data-testid="UserFollowedBy"], [data-profile-field="mutual-followers"]',
      )
        .filter(
          (el) =>
            safe(el, scope) &&
            !el.closest(bio) &&
            (!el.matches('a') || /\/followers_you_follow\/?$/.test(localLinkPath(el))),
        )
        .forEach((el) => {

          const block = mutualBlock(el, scope);

          mark(targets, block);

          fields.push(block);
        });
    }

    if (settings.hideFollowCount) {
      emptyFollowMessages(scope).forEach(hideElement);
    }

    if (settings.hideFollowCount || settings.hideAffiliates) {
      queryAll(scope, 'a[href]').forEach((link) => {

        const path = localLinkPath(link);

        if (
          settings.hideFollowCount &&
          /\/(followers|verified_followers|following)\/?$/.test(path) &&
          !link.closest(bio)
        ) {
          hideElement(link);
        } else if (
          settings.hideAffiliates &&
          /\/affiliates\/?$/.test(path) &&
          isProfilePath(path) &&
          !link.closest(`${bio}, ${bioTranslation}, ${website}`)
        ) {
          hideElement(link);
        }
      });
    }

    compactWrappers(scope, fields, targets);

    // On classic profiles the only scope may be a padded name or metadata wrapper.
    if (
      scope.matches(
        'div:not([data-testid]):has(> :is([data-testid="UserName"], [data-testid="UserProfileHeader_Items"]):only-child)',
      ) &&
      emptyAfterHiding(scope, targets)
    ) {
      mark(targets, scope);
    }
  }
}
