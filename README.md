# CleanX Chrome Extension

A cleaner experience on X. CleanX is a Chrome extension with optional timeline, navigation, interface, and profile controls, a dark settings panel, and locally bundled Open Sans.

[Install](https://chromewebstore.google.com/detail/cleanx/mllbjmjfffdibcobaeegjickngeidhgj) · [Load unpacked](#load-it-in-chrome) · [Controls](#controls) · [Compatibility](#alongside-minimal-twitter) · [Development](#development) · [Structure](#structure) · [Release and privacy](#release-status-and-privacy) · [License](#license)

Special thanks to [Minimal Theme for Twitter / X](https://github.com/typefully/minimal-twitter), originally created by Thomas Wang and developed by the Typefully team. Their open-source work helped inform CleanX's layout and compatibility handling.

This example uses a 750px timeline and hides view and like counts. All customizations start off.

| ![Timeline with Minimal layout enabled and the width set to 750px](assets/screenshots/01-timeline.png) | ![Distractions with view and like counts hidden](assets/screenshots/02-counts.png)                                                                                                                             |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Navigation with Calls and Creator Studio hidden](assets/screenshots/03-navigation.png)               | ![Interface with Open Sans enabled and Grok AI summaries hidden](assets/screenshots/04-interface.png)<br>![Profile controls for the default page, bio and follower details](assets/screenshots/05-profile.png) |

<details>
<summary>Toolbar popup</summary>

![CleanX toolbar popup with the same timeline settings](assets/screenshots/popup-preview.png)

</details>

## Load it in Chrome

1. Run `npm ci` and `npm run build` with Node.js 24 or newer.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked**, then select this project's **dist** directory.
4. Refresh any already open X tabs and open CleanX from Chrome's toolbar.

Every customization starts off. The master switch enables the extension without changing X until you choose a control. On Windows PowerShell with script execution disabled, use `npm.cmd` and `npx.cmd` in place of `npm` and `npx`.

## Controls

| Section      | Available controls                                                                                                                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Timeline     | Minimal layout, 600–1000px width, Following preference, and trends                                                                                                                                        |
| Distractions | Individual engagement counts, promoted posts, Boost button, follow suggestions, Home tabs, timeline and post borders                                                                                      |
| Navigation   | Individual menu items including Calls and Creator Studio, logo, account button, More, labels, centering, unread badges, and the closed Grok launcher                                                      |
| Interface    | Open Sans on X, Grok AI summary buttons, sidebar search visibility and transparency, Post button, notification counts in the browser title                                                                |
| Profile      | Default profile page; verification banner; hide bio and translation, professional category, location, website, follower/following links, affiliates, and followers you follow on profiles and hover cards |

The 500px-wide settings popup and full-page options view share preferences. The popup scrolls vertically within a 590px maximum height. Changes apply to open tabs automatically. Turn off **Enable CleanX** to pause without losing your choices. **Reset defaults** clears them. Minimal layout avoids chat and settings layouts. The trends exception requires Minimal layout and sufficient space beside the timeline. Hiding trends takes precedence. Profile controls do not change your saved account information.

Under **Navigation**, select the items you want to hide. A blue outline and slash mark each selected icon. Select it again to restore the item.

**Hide account button** and **Hide More** appear directly below **Hide the X logo**. They independently hide your avatar/account-menu button and the entire More (…) button, including unused wrapper spacing. The Profile navigation-link control remains separate. Both switches start off. Turning them off, pausing, or resetting restores the controls.

At desktop widths of 1100px and up, Minimal layout places your account directly below the navigation and floats the native Post button at the bottom right. Center vertically centers navigation and your account together; short windows retain a scrollable navigation area. **Icons** hides navigation text, including Chat and More, and shows only the account avatar. At widths of 1280px and up, **On hover** reveals each item's label when its full clickable area, including padding, is hovered or it receives keyboard focus. This includes More and account details. Empty sidebar space reveals no labels, and clicking an item does not keep its label visible after the pointer leaves. Labels remain available to screen readers, and opened menus retain their text.

Minimal layout keeps the right sidebar hidden when resizing, including below 1100px. Search uses the centered layout and hides its entire right sidebar, including filters, news, recommendations, and floating sidebar search; the main search input and results tabs remain available. Turning Minimal layout off or pausing CleanX restores the native sidebar. On other supported pages, floating sidebar search and optional Home trends appear only at desktop widths with sufficient room. Chat and settings retain their native layouts. Classic X's outer page wrappers expand with the timeline, and page loaders retain native flex alignment even before the content column mounts.

Opening Post, Reply, or another recognized modal preserves the layout of the page behind it, including timeline width, navigation, profile headers, and floating search/trends preferences. Closing a modal, browser Back/Forward, and nested dialogs retain that background until navigation restores or replaces the page. Standalone compose pages retain their native layout.

**Default profile page** uses the same segmented buttons as **Navigation labels**. **Default** leaves X's behavior unchanged, **Posts All** selects `/username/all`, and **Photos** selects `/username/media?filter=photo`. A saved choice applies once on your next visit to a profile's main URL. Explicit tab/filter links, manual tab changes, and Back/Forward keep their native behavior. CleanX activates X's native controls and blocks full-page fallback navigation; it never reloads the page to apply this preference. If the controls are unavailable or the switch cannot complete within five seconds, the current view stays usable.

**Verification banner**, directly below **Default profile page**, hides the entire verification promotion and its unused spacing on profiles and their content tabs, including Photos. This includes the personalized “@username, you aren’t verified yet” banner on other profiles, its background, and its close button. It starts off and works independently of Minimal layout. Turning it off, pausing, or resetting restores CleanX's changes. The native visitor-banner identifier works regardless of language or delayed profile loading; older banners use the English “You aren’t verified yet” heading and Get verified action within the profile header area. Verification badges, other Premium promotions, and matching content in posts or biographies remain available.

Profile headers use X's native sticky behavior, following Minimal Twitter's Sticky Header setting. X controls the available Follow/Following button, its visibility, and its actions. CleanX adds no Message or notification shortcuts; the original profile controls remain in place. Desktop Minimal layout hides profile Search on full profiles and their content tabs. Turning Minimal layout off, pausing CleanX, or resizing below 1100px restores Search.

**Timeline width** ranges from 600px to 1000px in 25px steps. **Default** returns the slider to 600px and lets X size the column. Previously saved widths still work.

Your chosen width applies to Home, profiles and their tabs, notifications, Explore, bookmarks, lists, communities, post details, and search. Content and page loaders expand with the column and adjust to the space beside native sidebars. Chat, standalone Grok, settings, and compose flows retain their native widths.

**Hide floating Grok button** hides recognized collapsed launchers, including nested and stateless dock variants; opened conversations remain usable. **Hide Grok AI summaries** independently hides contextual summary and explanation buttons in content and action menus. The Grok navigation control remains separate.

View, Reply, Repost, Like, and Bookmark counts are individual rows under **Distractions**. **Bookmark counts** appears directly below **Like counts** and hides numbers on bookmark actions in timelines and post details while keeping the bookmark icon and button usable. It starts off and is independent of Like counts and the Bookmarks navigation control. Like and Repost controls also hide their post-detail statistics links, including quote totals; the native Like and Repost buttons remain usable. **Followers and following** is in the Profile section and hides the entire links and labels, plus “Not followed by anyone you’re following” and its empty wrapper spacing on profiles and hover cards. **Followers you follow** removes the mutual-follow text, avatars, and empty wrapper spacing. Affiliates remains visible unless its own switch is enabled; the join date remains visible.

**Affiliates**, directly below **Followers and following**, hides the entire Affiliates link and count on profiles, their content tabs including Photos, and recognized hover cards. It starts off and works independently of the follower controls. Empty wrappers collapse, while shared rows retain their other details. Switching it off, pausing, or resetting restores CleanX's changes. The Affiliates directory and matching links in biographies, website fields, posts, and editing forms remain usable.

The profile-detail switches also apply to recognized hover cards. **Bio** hides its translation control and recognized translated text together with the biography. **Professional category** independently hides the account's category. **Followers and following** hides counts and links while keeping the Follow/Following action available. Empty field wrappers collapse and return when their settings are switched off.

**Boost button**, under **Distractions**, hides the Boost button beside a post’s More (…) menu. It starts off and works independently of **Promoted posts** and **View counts**. The menu remains available. Turning the switch off, pausing CleanX, or resetting restores the button.

**Follow suggestions**, under **Distractions**, also hides recognized recommendation cards, account carousels, and groups of suggestion rows on profiles and their content tabs. It works independently of Minimal layout and includes sidebar recommendations. Follower directories and people-search results remain available. Turning the switch off, pausing, or resetting restores the original content and controls.

Zen Writer Mode, an additional Photos tab, a custom CSS editor, and Typefully integrations are not included. The profile default uses X's existing Photos filter.

## Alongside Minimal Twitter

CleanX has its own preferences and namespaced styles. Use it for the additional controls while leaving overlapping settings at their defaults. Turning off a CleanX hide control removes its own rule; another extension may still hide the item. If you enable conflicting appearance settings in both extensions, choose one extension to control that aspect of the layout. Resetting or pausing CleanX leaves the other extension's changes in place.

## Development

```sh
git clone https://github.com/ricardosaracino/cleanx-chrome-extension.git
cd cleanx-chrome-extension
npm ci
npx playwright install chromium
npm run check
npm run test:e2e
npm run package
npm run screenshots
```

`npm run check` runs Prettier, ESLint, Stylelint, TypeScript, and the unit tests. Use `npm run lint:app` for JavaScript, TypeScript, and HTML, or `npm run lint:styles` for CSS. Run `npm run lint:fix` followed by `npm run format` to apply fixes across the project.

`npm run screenshots` captures the settings in display order. It saves the README images in [assets/screenshots](assets/screenshots/) and the 1280×800 Chrome Web Store images in [assets/screenshots/store](assets/screenshots/store/).

CleanX follows [Snap Copy’s formatting conventions](https://github.com/ricardosaracino/snap-copy). EditorConfig sets two-space indentation and LF line endings. Prettier targets 100 columns, sorts and merges TypeScript imports, and uses `scripts/block-spacing.cjs` for block spacing and braces. ESLint enforces the same formatting on application code and scripts. HTML and test files keep their existing spacing while ESLint checks the extension pages and test code. Generated files, caches, IDE files, the npm lockfile, and third-party licenses are excluded from formatting.

The development compiler is pinned to TypeScript 6.0.3 for compatibility with typescript-eslint.

`npm run dev` watches TypeScript. Restart it after changing static HTML, CSS, fonts, the manifest or `PRIVACY.md`. Reload the extension in Chrome and refresh X after rebuilding content scripts. `npm run package` validates the production manifest, resource paths, icons and ZIP, then writes `release/cleanx-0.2.2.zip` and its SHA-256 checksum. Build output and local IDE files are ignored by Git.

The browser tests load the real MV3 extension in a separate Chromium profile. They cover classic and redesigned X DOM fixtures, account placement and scrolling, button and account labels, content width across routes and viewport sizes, native Post behavior, collapsed Grok variants, dynamic hover cards, routing, reversibility, fonts, storage, accessibility, and virtualized ad behavior. To additionally test the real Minimal Twitter extension, provide an unpacked Chrome release:

```powershell
$env:CLEANX_REFERENCE_PATH = 'C:\path\to\minimal-twitter'
npm.cmd run test:e2e
```

The default suite skips only those four optional coexistence tests. The fixtures contain invented profile and post text; no account credentials or private browser profiles are used.

## Structure

- `src/shared`: typed preferences, neutral defaults, and per-key storage updates.
- `src/content`: layout adapters, feature modules, reversible DOM markers, and lifecycle management.
- `src/ui`: popup/options UI and the packaged privacy page.
- `scripts`: build, package validation, and screenshots.
- `tests`: unit tests, Chromium integration tests, and sanitized fixtures.

## Release status and privacy

**CleanX 0.2.2** groups settings into five sections in a refreshed dark theme. Adjust the timeline from 600px to 1000px in 25px steps, find engagement counts under **Distractions** and open the offline privacy policy from **Private by design**.

Existing preferences carry over. CleanX ignores saved values for the retired Unstick and Birthdate controls until **Reset defaults** clears them. Permissions and storage schema version 1 are unchanged.

See the [release guide](docs/store-listing.md) for store copy and upload files, and the [validation record](docs/validation.md) for test results and signed-in X checks. The build runs locally and publishes nothing.

CleanX uses X page content only to apply the settings you choose. It stores preferences locally and never sends your browsing activity, profiles or posts to the developer. It has no advertising, analytics or remote code. This use of data follows the Chrome Web Store User Data Policy, including its [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use). Read the [CleanX privacy policy](PRIVACY.md).

## License

CleanX is licensed under the [MIT License](LICENSE).

Open Sans is distributed under its SIL Open Font License. [Minimal Twitter](https://github.com/typefully/minimal-twitter) informed compatibility selectors and the virtualized-ad technique; its MIT notice is included in `assets/licenses` and the built extension. CleanX is independently implemented and is not affiliated with X or Minimal Twitter.
