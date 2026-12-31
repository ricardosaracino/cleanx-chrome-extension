# Changelog

## Unreleased

### Added

- Add **Hide communities** under **Profiles** to hide the Communities heading, cards and extra spacing above the profile tabs. It starts off, works independently of Minimal layout and leaves community links in bios, posts and navigation available.

### Technical Changes

- Clarify Git permissions, track [handoff status](handoffs/README.md) and add [continuous integration](.github/workflows/ci.yml) for extension checks and Chromium tests.
- Align README navigation and privacy formatting. Add [agent instructions](AGENTS.md#start-here) for settings, X page behaviour and offline policy checks.

## [0.4.0] - Draft

### Added

- Choose **For You** or **Following** under **Default timeline**. CleanX selects the feed once per Home visit and respects manual switches.
- Set **Default profile tab** to **Posts**, **Posts All**, **Media** or **Photos**. Media opens the unfiltered tab. Photos selects X’s photo filter. Direct links, browser history and manual tab changes keep their usual behavior.
- Use **Transparent Post button** to show a centered “Post” label on the sidebar or floating shortcut. Black text on light pages and white text on dark pages follow X’s theme. Hovering or focusing the shortcut adds a gray background. The composer’s submit button is unchanged.
- Hide the @handle, “Parody account” label and mask, date of birth or join date independently on profiles and hover cards. These switches start off and leave the name and verification badge visible. Empty detail rows collapse.
- Use **Hide user name** to remove the display name and badges below the profile photo while keeping the name in the pinned header. **Hide profile header count** hides the post or media total below that pinned name. Both switches start off and leave profile previews untouched.
- Use **Hide profile search** to hide the magnifying glass in the profile header at any window width. Minimal layout no longer hides it automatically. To keep it hidden after upgrading, turn on this switch under **Profiles**. The sidebar search setting remains independent.
- Turn on **Show descriptions** for brief explanations in the popup and settings page. CleanX remembers this choice.
- Close the toolbar popup with the × beside the **CleanX** heading. The smaller icon retains its click area and waits for pending settings changes to save.

### Improved

- Enable **Minimal layout** and **Use Open Sans font** on fresh installs while respecting saved choices for both switches.
- Give **Minimal layout** a thin main scrollbar with a transparent track and no arrows. The thumb is black in light mode and white in dark mode. Hide the extra scrollbar beside replies in the media viewer while keeping replies scrollable.
- Use a black background (`#000000`) in the popup, settings and privacy page, lighter cards and version badge (`#18181B`), and X blue (`#1D9BF0`) for accents, the privacy contact link and the extension icon.
- Widen the popup to 550px. Give cards equal margins, more padding, rounder corners, larger switches, thin row dividers and 24px between sections. Cards fit up to 482px in the popup and 572px on the settings page. Adjust the heading and subtitle position while keeping the first card in place.
- Group controls under **General / Timeline**, **Navigation**, **Interface**, **Posts** and **Profiles**. Use consistent labels and descriptions, expose related controls as groups to screen readers and keep all five section headings visible.
- Set main labels to 17px, descriptions and shortcut labels to 13px, and section headings to 20px. Enlarge the subtitle. Use 13.5px text for **Default timeline**, **Default profile tab** and **Navigation style**. Place choices beside their labels when space allows and below them in windows under 520px or with descriptions on.
- Keep the popup and settings page controls in place as their slim blue scrollbar appears. Use the same locally bundled Open Sans font stack with a system fallback across settings, the privacy page and X when the font switch is on.
- Rename the visibility switches **Hide X logo**, **Hide More menu** and **Hide account**. Each switch is on when its item is hidden. Saved visibility choices carry over.
- Arrange eleven navigation shortcuts in rows of six and five, with 40×40px buttons and 24px icons. The grid uses four columns in narrower views. Visible shortcuts are blue and hidden shortcuts are gray with a slash. **Chat**, **Subscription** and **History** retain saved **Messages**, **Premium** and **Bookmarks** choices.
- Recognize **Creator Studio** at `/i/jf/creators/studio`, earlier links and the exact shortcut label on alternate routes.
- Move **Transparent search bar** below **Hide search bar**. Search and Post both keep their transparency settings while hidden. **Hide Trends** now controls the Home card as well as the sidebar.
- Reduce repeated page searches, layout measurements and storage reads when X updates or settings change. Keep the popup, options page and open tabs in sync.
- Explain local preferences, theme detection, default tab selection through X’s own controls and pausing customizations in the bundled privacy policy.

### Fixed

- Fix **Hide bio** leaving text, mentions and links visible in profile previews that lack the usual bio marker. The bio, translation control and empty spacing disappear together.
- Fix the browser font overriding bundled Open Sans in settings. The font switch affects text on X only.
- Preserve settings changes and removals that arrive while a new tab is still reading its saved preferences.

### Removed

- Remove **Lists**, **Communities**, **Jobs**, **Topics** and **Verified Orgs** from the shortcut grid. Their retired preferences no longer hide links in the sidebar or More menu.
- Remove the timeline width reset button, welcome message, status dot and customization count. The width slider displays the selected width in pixels.
- Remove the redundant **Labels** mode. Saved selections use **Default**. **On hover** and **Icons only** remain available.
- Remove the track background and arrow buttons from the popup and settings scrollbars.

### Technical Changes

- Keep storage schema version 1, permissions and site access unchanged. No manual migration is required. Both profile date controls start off even if an earlier installation saved a Birthdate preference.
- Share the rendered page and primary column across content features, skip unused navigation and sidebar scans, and reuse measurements and shared content ancestors. Consolidate profile and navigation selectors and link handling.
- Replace repeated settings reads with a single initial snapshot and local change events. Reuse rendered controls, centralize defaults and remove the obsolete reset helper.
- Cover classic and redesigned profile headers, independent name and handle visibility, media totals, replacement controls and restoring Search across layout changes.
- Share browser fixture setup and verify navigation label styles in one frame. Add coverage for default tabs, profile fields, empty rows, settings descriptions, saved choices, startup changes, removals and listener cleanup.
- Check package and lockfile versions before building. Verify packaged resources, site access and every archived file against the build, and export matching store notes beside the ZIP and checksum.
- Refresh the README, privacy policy and screenshots. Use a wider capture area for the five store images, include the full Navigation card and demonstrate optional post descriptions.
- Enforce consecutive imports without blank lines in JavaScript and TypeScript, including scripts and tests. Limit automated edits and fixes to this repository.

## [0.2.2] - 2026-12-18

### Added

- Choose **Posts All** or **Photos** as the default view when opening a profile. Direct links, manual tab changes and browser history still work as usual.
- Hide profile verification banners and Affiliates links separately. The Affiliates setting also applies to hover cards.
- Hide bookmark counts and the Boost button independently. The bookmark button and post menu remain available.
- Hide the account button and **More** menu separately from the Profile navigation link.
- Use Minimal Layout on Search to center results and hide the right sidebar while keeping the search field and results tabs available.

### Improved

- Adjust the timeline from 600px to 1000px in 25px steps, down from 50px. Existing widths and other preferences carry over without a migration or new permissions.
- Grouped settings into five sections and made selected navigation icons easier to identify with a blue outline and slash.
- Refreshed the extension icon. The footer now shows the version on the left and the **Private by Design** link to the offline privacy policy on the right.
- Expanded **Follow Suggestions** to hide complete recommendation panels and carousels on profiles, Notifications and Bookmarks while keeping follower lists and people search available.

### Fixed

- Kept the inline reply toolbar usable when the character counter appears after typing.
- Hiding view counts now removes the count and separator beside the post timestamp.
- Hiding follower links now also removes the message shown when there are no mutual followers and closes the gap it left.
- Navigation labels now appear only when you hover over an item or focus it with the keyboard in **On Hover** mode.
- Hiding Premium now covers the signup shortcut. Hiding navigation items leaves unrelated post and account menu actions available.
- Fixed promoted posts, unread badges and engagement counts reappearing when X reuses page elements. Improved detection of translated trends cards.

### Removed

- Removed custom profile header positioning and the extra Message and notification shortcuts. X now controls the sticky header and Follow button.
- Removed the popup expand button, **Reset defaults** and the save status row. Settings still save automatically and report errors.

### Technical Changes

- Generated the bundled privacy page from `PRIVACY.md` and strengthened package checks for bundled resources.
- Expanded unit and Chromium tests for saved settings, profile controls, dynamic content and offline privacy. Added checks that opening Post or Reply preserves the timeline width and sidebar layout behind the dialog.
- Updated development dependencies and standardized formatting and import sorting with EditorConfig, Prettier and ESLint. Added Stylelint and HTML accessibility checks.
- Automated separate README and Chrome Web Store screenshots and added promotional images and a GitHub social preview.
- Renamed the repository and npm package to `cleanx-chrome-extension`, updated support and privacy links, and added the MIT license and contributor guidelines.

## [0.1.4] - 2026-12-08

### Added

- Customize X with an optional Minimal layout, adjustable timeline width and a preference for the Following feed.
- Hide promoted posts, follow suggestions, trends and individual view, reply, repost and like counts.
- Choose which navigation items, labels, badges, Grok controls and profile details appear. Use the bundled Open Sans font on X.
- Save preferences locally, apply changes to open tabs and pause CleanX without losing settings. All customizations start off.

### Technical Changes

- Added support for classic and redesigned X layouts, automated unit and browser tests, and local packaging with ZIP validation and SHA-256 checksums.
