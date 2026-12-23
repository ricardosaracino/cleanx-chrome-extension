import type { Settings } from '../shared/settings.ts';
import type { PageContext } from './page-context.ts';
import { queryAll } from './selectors.ts';

function visibleBounds(element: Element): DOMRect | null {

  const rect = element.getBoundingClientRect();

  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden'
    ? rect
    : null;
}

// Measurements live in our stylesheet, never in inline styles on X's elements.
// Observe only the fixed controls: label expansion, fonts, and dock rerenders can
// change their size without a viewport resize or a DOM mutation.
export class LayoutController {

  private observer: ResizeObserver;

  private observed = new Set<Element>();

  private freeSpace = 0;

  private nativeStyles = '';

  constructor(schedule: () => void) {

    this.observer = new ResizeObserver(schedule);
  }

  styles(document: Document, settings: Settings, page: PageContext): string {

    const minimal = settings.minimalLayout && page.layoutAllowed && innerWidth >= 1100;

    const custom = settings.timelineWidth !== null && page.layoutAllowed && innerWidth >= 988;

    const native = custom && !minimal ? document.querySelector('[data-cleanx-width-native]') : null;

    if (!minimal && !native) {
      if (custom && !page.primary) {
        return this.nativeStyles;
      }

      this.clear();

      return '';
    }

    const controls = queryAll(
      document,
      '[data-cleanx-nav-stack], [data-cleanx-nav-fixed], [data-cleanx-dock-launcher], [data-cleanx-compose], [data-cleanx-width-layout], [data-cleanx-width-root], [data-cleanx-width-frame], [data-cleanx-width-sidebar]',
    );

    const next = new Set(controls);

    for (const element of this.observed) {
      if (!next.has(element)) {
        this.observer.unobserve(element);
      }
    }

    for (const element of next) {
      if (!this.observed.has(element)) {
        this.observer.observe(element);
      }
    }

    this.observed = next;

    if (native?.parentElement) {
      const parent = native.parentElement;

      const rect = parent.getBoundingClientRect();

      const style = getComputedStyle(parent);

      const px = (value: string) => parseFloat(value) || 0;

      // Classic X's inner flex row shrink-wraps its children. Measure its outer
      // main region so a previously clamped column can grow on a wider window.
      const main = native.closest('main');

      const boundary = main && main !== native ? main : parent;

      const bounds = boundary === parent ? rect : boundary.getBoundingClientRect();

      const outerPadding = boundary === parent ? 0 : px(getComputedStyle(boundary).paddingRight);

      let reserved = 0;

      for (const sidebar of controls) {
        if (!sidebar.matches('[data-cleanx-width-sidebar]') || !parent.contains(sidebar)) {
          continue;
        }

        const sidebarRect = visibleBounds(sidebar);

        if (sidebarRect) {
          const sidebarStyle = getComputedStyle(sidebar);

          reserved +=
            sidebarRect.width +
            px(sidebarStyle.marginLeft) +
            px(sidebarStyle.marginRight) +
            px(style.columnGap);
        }
      }

      const available = Math.floor(
        Math.max(
          0,
          Math.min(bounds.right, document.documentElement.clientWidth) -
            Math.max(rect.left, bounds.left) -
            outerPadding -
            px(style.paddingLeft) -
            px(style.paddingRight) -
            reserved,
        ),
      );

      this.nativeStyles = `@media(min-width:988px){html[data-cleanx-route~="content"]{--cleanx-available-width:${available}px}}`;

      return this.nativeStyles;
    }

    const compose = controls.find((element) => element.matches('[data-cleanx-compose]'));

    const postWidth = compose?.getBoundingClientRect().width ?? 52;

    let navEnd = 0;
    let bottom = 24;

    for (const control of controls) {
      if (!control.matches('[data-cleanx-nav-stack], [data-cleanx-dock-launcher]')) {
        continue;
      }

      const rect = visibleBounds(control);

      if (!rect) {
        continue;
      }

      if (control.matches('[data-cleanx-nav-stack]')) {
        navEnd = Math.max(navEnd, rect.right);

        continue;
      }

      if (
        rect.right > innerWidth - 16 - postWidth - 12 &&
        rect.left < innerWidth &&
        rect.top >= innerHeight / 2 &&
        rect.bottom <= innerHeight
      ) {
        bottom = Math.max(bottom, innerHeight - rect.top + 12);
      }
    }

    if (page.primary) {
      this.freeSpace = innerWidth - page.primary.getBoundingClientRect().right;
    }

    return `@media(min-width:1100px){html[data-cleanx-route~="minimal"]{--cleanx-nav-clearance:${Math.ceil(navEnd + 16)}px;--cleanx-search-visibility:${this.freeSpace >= 244 ? 'visible' : 'hidden'};--cleanx-trends-visibility:${this.freeSpace >= 332 ? 'visible' : 'hidden'}}html[data-cleanx-route~="minimal"] [data-cleanx-compose]{bottom:${Math.ceil(bottom)}px!important}}`;
  }

  clear(): void {

    this.observer.disconnect();

    this.observed.clear();

    this.freeSpace = 0;
    this.nativeStyles = '';
  }
}
