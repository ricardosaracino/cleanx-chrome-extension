# CleanX Chrome Extension

CleanX lets you choose which parts of X to see in Chrome. Set the width of your feed, choose where Home and profiles open, and hide individual controls or counts. Your preferences stay in your browser.

**[Install CleanX from the Chrome Web Store](https://chromewebstore.google.com/detail/cleanx/mllbjmjfffdibcobaeegjickngeidhgj)** · [Load unpacked](#load-it-in-chrome) · [Controls](#controls) · [Compatibility](#alongside-minimal-twitter) · [Development](#development) · [Structure](#structure) · [Release status](#release-status-and-privacy)

[Privacy policy](PRIVACY.md) · [MIT license](LICENSE) · [Agent guide](AGENTS.md) · [Changelog](CHANGES.md)

Special thanks to [Minimal Theme for Twitter / X](https://github.com/typefully/minimal-twitter), originally created by Thomas Wang and developed by the Typefully team. Their open-source work helped inform CleanX's layout and compatibility handling.

The examples below show a 750px timeline, two hidden shortcuts and hidden view and like counts. **Show descriptions** adds the explanations shown under Posts. [Preview the toolbar popup](assets/screenshots/popup-preview.png).

| ![General / Timeline with Minimal layout, a 750px timeline and Open Sans](assets/screenshots/01-timeline.png) | ![Navigation with Calls and Articles hidden](assets/screenshots/02-navigation.png)           |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| ![Interface with Grok summaries hidden](assets/screenshots/03-interface.png)                                  | ![Posts with descriptions and hidden view and like counts](assets/screenshots/04-counts.png) |
| ![Profiles with dates, bio and follower details hidden](assets/screenshots/05-profile.png)                    |                                                                                              |

## Load it in Chrome

1. Run `npm ci` and `npm run build` with Node.js 24 or newer.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked**, then select this project's **dist** directory.
4. Refresh any already open X tabs and open CleanX from Chrome's toolbar.

**Minimal layout** and **Use Open Sans font** start on. You can switch them off independently. CleanX keeps any saved choices for these settings. On Windows PowerShell with script execution disabled, use `npm.cmd` and `npx.cmd` in place of `npm` and `npx`.

## Controls

| Section            | Available controls                                                                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| General / Timeline | Timeline width, Minimal layout, Open Sans, default timeline and default profile tab                                                                                               |
| Navigation         | Visible navigation items, label style, vertical centering, X logo, account and More menu                                                                                          |
| Interface          | Unread badges, Trends, follow suggestions, Home tabs, borders, Grok controls, search bar, Post button and browser tab notifications                                               |
| Posts              | View, reply, repost, like and bookmark counts, promoted posts and the Boost button                                                                                                |
| Profiles           | Verification banner, name, @handle, header count, profile search, parody label, bio, category, location, website, dates, follow counts, affiliates, “Followed by” and communities |

The 550px toolbar popup and the full settings page share the same controls. The popup scrolls within a maximum height of 590px. Choices move below their labels in windows narrower than 520px or when **Show descriptions** is on. Changes apply to open tabs automatically. Turn off **Enable customizations** to pause without losing your choices.

### General and timeline

Under **General / Timeline**, choose **For You** or **Following** as the **Default timeline**. CleanX selects that feed once when you open Home. You can then switch feeds manually.

**Default profile tab** offers **Posts** (the profile’s main page), **Posts All** (`/username/all`), **Media** (`/username/media`) and **Photos** (`/username/media?filter=photo`). Your choice applies on the next visit to a profile’s main URL. Direct links, manual tab changes and browser history keep their native behavior. CleanX uses X’s own controls and leaves the current view in place if the switch cannot complete within five seconds.

**Timeline width** ranges from 600px to 1000px in 25px steps. The slider shows the current width in pixels. Previously saved widths still work.

Your chosen width applies to Home, profiles and their tabs, notifications, Explore, bookmarks, lists, communities, post details, and search. Content and page loaders expand with the column and adjust to the space beside native sidebars. Chat, standalone Grok, settings, and compose flows retain their native widths.

### Minimal layout

**Minimal layout** gives the page a thin scrollbar with a transparent track and no arrows. It switches between black in light mode and white in dark mode. Replies in the media viewer still scroll without a second scrollbar.

At desktop widths of 1100px and up, Minimal layout places your account directly below the navigation and floats the native Post button at the bottom right. **Center navigation vertically** moves the menu and account together. Short windows keep the menu scrollable. **Icons only** hides navigation text, including Chat and More, and shows only the account avatar. At widths of 1280px and up, **On hover** reveals each item's label when its full clickable area, including padding, is hovered or it receives keyboard focus. This includes More and account details. Empty sidebar space reveals no labels, and clicking an item does not keep its label visible after the pointer leaves. Labels remain available to screen readers, and opened menus retain their text.

Minimal layout keeps the right sidebar hidden when resizing, including below 1100px. Search uses the centered layout and hides its entire right sidebar, including filters, news, recommendations, and floating sidebar search. The main search input and results tabs remain available. Turning Minimal layout off or pausing CleanX restores the native sidebar. On other supported pages, floating sidebar search and optional Home trends appear only at desktop widths with sufficient room. Chat and settings retain their native layouts. Classic X's outer page wrappers expand with the timeline, and page loaders retain native flex alignment even before the content column mounts.

Opening Post, Reply, or another recognized modal preserves the layout of the page behind it, including timeline width, navigation, profile headers, and floating search/trends preferences. Closing a modal, browser Back/Forward, and nested dialogs retain that background until navigation restores or replaces the page. Standalone compose pages retain their native layout.

### Navigation

Under **Navigation**, all shortcuts start selected in blue. Deselect a shortcut to hide it from the sidebar and the More menu. Its icon turns gray with a slash. Select it again to restore it.

Turn on **Hide X logo**, **Hide account** or **Hide More menu** to remove that item from the sidebar and close the gap. The Profile shortcut has its own button in the grid.

### Interface

**Hide Trends** hides trending topics, including the floating card on Home.

Under **Interface**, **Transparent search bar** and **Transparent Post button** sit below their respective hide switches. The transparent shortcut shows “Post” in black in light mode and white in dark mode, both in the sidebar and when floating. Hiding either control preserves its transparency setting.

Under **Interface**, **Hide Grok button** hides the floating launcher. **Hide Grok summaries** hides summary and explanation buttons on posts, profiles and in menus. The Grok navigation item has its own button in the grid. Open conversations stay available.

**Hide follow suggestions**, under **Interface**, also hides recognized recommendation cards, account carousels, and groups of suggestion rows on profiles and their content tabs. It works independently of Minimal layout and includes sidebar recommendations. Follower directories and people-search results remain available. Turning the switch off or pausing CleanX restores the original content and controls.

### Posts

Under **Posts**, hide view, reply, repost, like and bookmark counts independently. The buttons still work. Hiding like and repost counts also hides the corresponding statistics on post details, including quote totals.

**Hide Boost button**, under **Posts**, hides the Boost button beside a post’s More (…) menu. It starts off and works independently of **Hide promoted posts** and **Hide view counts**. The menu remains available. Turning the switch off or pausing CleanX restores the button.

### Profiles

The profile controls change what you see in your browser and leave your account details intact. Most profile details can also be hidden on recognized hover cards. **Hide bio** hides mentions, links, the translation control and recognized translated text with the biography, including in previews that omit the usual bio marker. **Hide professional category** independently hides the account's category. Hiding counts leaves the Follow and Following buttons available. Empty field wrappers collapse and return when their settings are switched off.

These switches under **Profiles** start off and work independently.

| Switch                        | What it hides                                                                                                         |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Hide user name**            | The display name and badges below the profile photo. The pinned name and hover cards stay visible.                    |
| **Hide user handle**          | The @username on profiles and hover cards.                                                                            |
| **Hide profile header count** | The post or media total below the pinned name, such as “1,767 photos & videos”.                                       |
| **Hide profile search**       | The magnifying glass in the profile header at any window width. The sidebar search and search results stay available. |
| **Hide parody account label** | The “Parody account” text and mask icon.                                                                              |
| **Hide communities**          | The Communities heading and cards above profile tabs. Links in bios, posts and navigation stay visible.               |

**Hide date of birth** and **Hide date joined** hide each date separately, including its icons and link where present. Both switches start off. The details row stays visible while it contains another field, such as a location or website. Hiding the last field also removes the empty space above the profile tabs.

**Hide followers & following counts** hides the links, labels and empty-state message. **Hide “Followed by”** hides the names and avatars of people you follow who also follow that account.

**Hide affiliates** hides the entire Affiliates link and count on profiles, their content tabs including Photos, and recognized hover cards. It starts off and works independently of the follower controls. Empty wrappers collapse, while shared rows retain their other details. Switching it off or pausing CleanX restores the link and count. The Affiliates directory and matching links in biographies, website fields, posts, and editing forms remain usable.

**Hide verification banner**, under **Profiles**, hides the entire verification promotion and its unused spacing on profiles and their content tabs, including Photos. This includes the personalized “@username, you aren’t verified yet” banner on other profiles, its background, and its close button. It starts off and works independently of Minimal layout. Turning it off or pausing CleanX restores the banner. The native visitor-banner identifier works regardless of language or delayed profile loading. Older banners use the English “You aren’t verified yet” heading and Get verified action within the profile header area. Verification badges, other Premium promotions, and matching content in posts or biographies remain available.

Profile headers use X's native sticky behavior, including when a composer is open. X controls the available Follow/Following button, its visibility, and its actions. CleanX adds no Message or notification shortcuts. The original profile controls remain in place. Minimal layout leaves profile Search visible by default. To keep it hidden after upgrading, turn on **Hide profile search**.

Zen Writer Mode, an additional Photos tab, a custom CSS editor, and Typefully integrations are not included. The profile default uses X's existing Photos filter.

## Alongside Minimal Twitter

CleanX has its own preferences and namespaced styles. Turn off any overlapping CleanX settings you prefer to manage in Minimal Twitter. Turning off a CleanX hide control removes its own rule. Another extension may still hide the item. If you enable conflicting appearance settings in both extensions, choose one extension to control that aspect of the layout. Pausing CleanX leaves the other extension's changes in place.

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

CleanX follows [Snap Copy’s formatting conventions](https://github.com/ricardosaracino/snap-copy-web). EditorConfig sets two-space indentation and LF line endings. Prettier targets 100 columns, sorts and merges TypeScript imports, and uses `scripts/block-spacing.cjs` for block spacing and braces. ESLint enforces the same formatting on application code and scripts. ESLint also disallows blank lines between consecutive imports, including in tests. HTML and test files otherwise keep their existing spacing. Generated files, caches, IDE files, the npm lockfile, and third-party licenses are excluded from formatting.

The development compiler is pinned to TypeScript 6.0.3 for compatibility with typescript-eslint.

`npm run dev` watches TypeScript. Restart it after changing static HTML, CSS, fonts, the manifest or `PRIVACY.md`. Reload the extension in Chrome and refresh X after rebuilding content scripts. The package and screenshot commands write local files only.

| Command               | Output for the 0.4.0 draft                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run package`     | `release/cleanx-0.4.0.zip`, its `.zip.sha256` checksum and `release/cleanx-0.4.0-notes.txt` from [the store changelog](CHANGES_STORE.md#040---draft) |
| `npm run screenshots` | Five README images, five store images, the popup preview and `release/store-icon128.png`                                                             |

Packaging checks versions, site access, required resources and icon sizes. It unpacks the ZIP in memory and checks every file against `dist/`. Generated builds, local releases and IDE files are ignored by Git.

The browser tests load the real MV3 extension in a separate Chromium profile. They cover classic and redesigned X DOM fixtures, account placement and scrolling, button and account labels, content width across routes and viewport sizes, native Post behavior, collapsed Grok variants, dynamic hover cards, routing, reversibility, fonts, storage, accessibility, and virtualized ad behavior. To additionally test the real Minimal Twitter extension, provide an unpacked Chrome release:

```powershell
$env:CLEANX_REFERENCE_PATH = 'C:\path\to\minimal-twitter'
npm.cmd run test:e2e
```

The default suite skips only those four optional coexistence tests. The fixtures use invented profiles and posts. Tests run without account credentials or private browser profiles.

## Structure

- `src/shared`: typed preferences, defaults, and per-key storage updates.
- `src/content`: layout adapters, feature modules, reversible DOM markers, and lifecycle management.
- `src/ui`: popup/options UI and the packaged privacy page.
- `scripts`: build, package validation, and screenshots.
- `tests`: unit tests, Chromium integration tests, and sanitized fixtures.

## Release status and privacy

The [0.4.0 draft](CHANGES.md#040---draft) brings the changes since [0.2.2](CHANGES.md#022---2026-12-18) together in one update. It adds default Home and profile views, more profile controls and a wider popup. The main scrollbar and transparent Post label follow X’s theme. The content script shares page measurements and applies local settings changes without rereading every preference.

Saved visibility choices carry over. **Hide Trends** now controls trends on Home as well as in the sidebar. The retired **Labels** mode now uses **Default**. Both profile date controls start off, even if a previous installation saved a Birthdate preference. Permissions and storage schema version 1 are unchanged.

See the [release guide](docs/store-listing.md) for store copy and upload files, and the [validation record](docs/validation.md) for test results and signed-in X checks. The build runs locally and publishes nothing.

CleanX reads X page content in your browser to apply your choices. Default feed and profile selections use X’s own controls, which may load content from X. It stores preferences locally and never sends your browsing activity, profiles or posts to the developer. It has no advertising, analytics or remote code. This use of data follows the Chrome Web Store User Data Policy, including its [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use). Read the [CleanX privacy policy](PRIVACY.md) or select **Private by Design** in settings to open the bundled copy offline.

## License

[MIT License](LICENSE) · Copyright © 2026 Ricardo Saracino

Open Sans is distributed under its SIL Open Font License. [Minimal Twitter](https://github.com/typefully/minimal-twitter) informed compatibility selectors and the virtualized-ad technique. Its MIT notice is included in `assets/licenses` and the built extension. CleanX is independently implemented and is not affiliated with X or Minimal Twitter.
