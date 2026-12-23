# Changelog

## Unreleased

### Improved

- Increase the button text for **Default timeline**, **Default profile tab** and **Navigation style** to 13.5px in the popup and settings page. Stack choices below their headings in windows narrower than 520px so the labels stay on one line.
- Standardize the popup, settings and privacy page backgrounds on zinc-950 (`#09090B`). Use zinc-900 (`#18181B`) for settings cards and the version badge, and `#1D9BF0` for blue accents and the extension icon.
- Give the X page scrollbar a slim thumb, a transparent track and no arrow buttons in **Minimal layout**. The thumb is black in light mode and white in dark mode. Hide the extra scrollbar beside replies in the media viewer while keeping replies scrollable.
- Match the **Transparent Post button** label to X’s theme in the sidebar and when floating. Use black text in light mode and white text in dark mode. Adjust the shadow and the background on hover and focus to keep the label readable.
- Use the same Open Sans font stack in the popup, settings, privacy policy and on X when **Use Open Sans font** is on. Register the bundled regular and italic fonts as **Open Sans** and fall back to the system UI font when needed.

### Fixed

- Fixed **Hide bio** leaving text, mentions and links visible in profile hover cards that omit the usual bio marker. The bio, translation control and empty spacing disappear together.

### Removed

- Removed the arrows and track background from scrollbars in the popup and settings page, keeping the slim blue thumb.

### Technical Changes

- Enforce consecutive imports without blank lines in JavaScript and TypeScript, including scripts and tests.
- Limit agent edits and automated fixes to this repository.

## [0.3.0] - Draft

### Added

- Close the toolbar popup with the smaller × button beside the **CleanX** heading. It keeps the same click area and finishes saving pending changes before closing.
- Choose **For You** or **Following** under **Default timeline**. CleanX selects the feed once per Home visit and respects manual switches.
- Choose **Posts**, **Posts All**, **Media** or **Photos** under **Default profile tab**. Media opens the unfiltered media tab and Photos selects the photo filter.
- Turn on **Transparent Post button** to keep “Post” centered on the sidebar or floating shortcut. The background changes from transparent to gray on hover or focus. Turn it off to restore X’s original text or icon color immediately. The option starts off and leaves the composer’s submit button unchanged.
- Hide the @handle and the “Parody account” label with its mask icon independently on profiles and hover cards. Both switches start off. Hiding either row keeps the display name and verification badge visible.
- Hide dates of birth and join dates independently on profiles and hover cards. The details row collapses when the last visible field is hidden. Both switches start off, even if an earlier installation saved a Birthdate preference.
- Turn on **Show descriptions** for brief explanations in the popup and settings page. The switch starts off and remembers your choice.

### Improved

- Set the toolbar popup to 550px wide with equal margins on both sides of the cards. Cards measure up to 482px in the popup and 572px on the settings page. They shrink to fit narrow windows.
- Moved the popup heading and subtitle slightly down and to the right. The close button stays in the upper-right corner and the first card stays in place.
- Gave the charcoal settings cards more padding, rounder corners, larger switches and a thin divider between rows. Kept 24px before each section.
- Kept the five main headings visible and made the groups in **Interface**, **Posts** and **Profiles** available to screen readers without extra title rows.
- Set main settings labels, including **Enable customizations**, to 17px with the same medium weight in both settings views. Set descriptions and navigation shortcut labels to 13px. Kept section headings at 20px and enlarged the “A cleaner X experience” subtitle.
- Grouped settings under **General / Timeline**, **Navigation**, **Interface**, **Posts** and **Profiles**. Used sentence case and matching descriptions for related controls, including all five post counts.
- Enabled **Minimal layout** and **Use Open Sans font** by default. Existing saved choices for either switch still apply.
- Renamed the navigation switches **Hide X logo**, **Hide More menu** and **Hide account**. Each switch is on when its item is hidden. Saved visibility preferences carry over.
- Arranged the eleven navigation shortcuts in two rows of six and five, keeping 40×40px buttons and 24px icons. The grid switches to four columns in narrower views. **Creator Studio** recognizes `/i/jf/creators/studio`, earlier links and the exact shortcut label when X uses a different URL. **Messages**, **Premium** and **Bookmarks** now appear as **Chat**, **Subscription** and **History**. Saved choices carry over. Visible shortcuts are blue and hidden shortcuts are gray with a slash.
- Moved **Transparent search bar** below **Hide search bar** in **Interface**. Both the search bar and Post button keep their transparency preferences while hidden.
- Placed timeline, profile and navigation choices beside their labels when space allows. The full **General / Timeline** section fits in the popup with descriptions off. Choices stack under the labels on narrow screens or when descriptions are on.
- Added a slim blue scrollbar on a dark track to the popup and settings page. Reserved space keeps controls in place when the scrollbar appears.
- Consolidated trend visibility under **Hide Trends**. With Minimal layout on, Home can show trends when there is room and this switch is off.
- Updated the bundled privacy policy to explain how default timeline and profile choices use X’s own controls and how to pause customizations.

### Fixed

- Fixed the browser font overriding bundled Open Sans in the popup and settings page. The **Use Open Sans font** switch and its description clarify that the setting applies only to text on X.

### Removed

- Removed **Lists**, **Communities**, **Jobs**, **Topics** and **Verified Orgs** from the navigation grid. Their old preferences no longer hide links in the sidebar or More menu.
- Removed the timeline width reset button. The slider displays the selected width in pixels.
- Removed the welcome message, status dot and customization count.
- Removed the redundant **Labels** navigation option. Saved **Labels** selections use **Default**. The other choices are **On hover** and **Icons only**.

### Technical Changes

- Kept storage schema version 1, site access and permissions unchanged. No manual migration is required.
- Added coverage for profile handles, parody labels, dates, empty rows, default tabs, saved preferences, accessible descriptions, profile groups and row heights across both settings views.
- Check navigation label styles in one browser frame per interaction to reduce test timeouts.
- Widened the screenshot viewport so taller settings cards fit the Chrome Web Store crop. Refreshed the README and store images, including the full Navigation card and optional post descriptions. Removed the extra popup preview so the README shows each settings section once.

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
