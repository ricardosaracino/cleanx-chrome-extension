# CleanX · Chrome Web Store update

Update the [existing CleanX listing](https://chromewebstore.google.com/detail/cleanx/mllbjmjfffdibcobaeegjickngeidhgj) in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole). The item ID is `mllbjmjfffdibcobaeegjickngeidhgj`.

## Submission files

The 0.4.0 draft updates the published 0.2.2 release. Run `npm run package` and `npm run screenshots` from the project root to regenerate the submission files.

| Dashboard field                   | File                                                               |
| --------------------------------- | ------------------------------------------------------------------ |
| Package → Upload new package      | `release/cleanx-0.4.0.zip`                                         |
| Store icon                        | `release/store-icon128.png`                                        |
| Screenshot 1 · General / Timeline | [01-timeline.png](../assets/screenshots/store/01-timeline.png)     |
| Screenshot 2 · Navigation         | [02-navigation.png](../assets/screenshots/store/02-navigation.png) |
| Screenshot 3 · Interface          | [03-interface.png](../assets/screenshots/store/03-interface.png)   |
| Screenshot 4 · Posts              | [04-counts.png](../assets/screenshots/store/04-counts.png)         |
| Screenshot 5 · Profiles           | [05-profile.png](../assets/screenshots/store/05-profile.png)       |

The five [store screenshots](../assets/screenshots/store/) are 1280×800. The narrower [README images](../assets/screenshots/) and toolbar preview are for documentation. Keep `release/cleanx-0.4.0.zip.sha256` for local integrity checks.

The saved listing below describes version 0.2.2. Its statement that every customization starts off predates the new defaults for Minimal layout and Open Sans. The current pause switch is labeled **Enable customizations**.

## Listing copy

| Field             | Value                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| Name              | CleanX                                                                                             |
| Short description | Make X your own. Customize your timeline, navigation, and profiles with simple, optional controls. |
| Language          | English                                                                                            |
| Category          | Functionality & UI                                                                                 |
| Support           | [CleanX repository](https://github.com/ricardosaracino/cleanx-chrome-extension)                    |

### Detailed description

CleanX lets you choose what you see on X (Twitter). Give posts more room, hide the numbers under them or start on Following. Every customization starts off.

- Set your timeline width from 600 to 1000 pixels in 25-pixel steps. Center the timeline with Minimal layout or hide trends.
- Hide view, reply, repost, like and bookmark counts independently. The buttons still work. You can also hide promoted posts, the Boost button and follow suggestions.
- Hide individual navigation items, show icons alone or reveal labels on hover. Control unread badges and the floating Grok button separately.
- Use Open Sans, hide Grok AI summary buttons or remove the notification count from the browser tab.
- Choose the default profile view and hide details such as bios, websites and follower links. These changes affect your browser and leave your account information intact.

Open CleanX from the Chrome toolbar. Changes apply automatically to open X tabs. Turn off Enable CleanX to pause and keep your choices.

CleanX reads the X page in your browser to apply your choices. It saves preferences locally in Chrome and has no advertising or analytics. It never sends your browsing activity, profiles or posts to the developer.

CleanX works in desktop Chrome and is independent of X.

### What's new

Packaging copies the [0.4.0 draft](../CHANGES_STORE.md#040---draft) into `release/cleanx-0.4.0-notes.txt` with a short heading. Use that file for the update text. Keep the detailed description above unchanged.

## Privacy practices

### Single purpose

Customize the layout and visible controls on X according to the user's preferences.

### Storage

CleanX saves preferences in Chrome's local extension storage so they persist across browser sessions and apply to all open X tabs. It does not sync settings across devices.

### Site access

The content script runs only on HTTPS pages at x.com, twitter.com and mobile.twitter.com. It checks the page address, tab title, page theme and page elements to apply the selected layout, navigation, count and profile settings as the page changes.

### Remote code

No. The extension bundles its scripts, styles, icons and fonts.

### Data use

Page content is processed in the tab. CleanX stores only local settings and does not send page content or browsing history to the developer or advertisers. Selecting the default timeline or profile tab can cause X to load content through its own controls. Review the dashboard disclosures and Limited Use certification against the [privacy policy](../PRIVACY.md).

### Privacy policy URL

Use `https://github.com/ricardosaracino/cleanx-chrome-extension/blob/main/PRIVACY.md` to link directly to the [CleanX privacy policy](../PRIVACY.md). The existing listing links to [docs/privacy-policy.md](https://github.com/ricardosaracino/cleanx-chrome-extension/blob/main/docs/privacy-policy.md). Check that the direct link opens while signed out before changing the dashboard URL.

## Test instructions for reviewers

1. Install CleanX and open its toolbar popup. On a fresh install, **Minimal layout** and **Use Open Sans font** are on. Turn on Show descriptions to see brief explanations. No CleanX account is needed.
2. Open a signed-in X timeline in desktop Chrome. On a wide window, set Timeline width to 775px. Try For You and Following under Default timeline. Open CleanX’s options from Chrome’s extensions page and confirm the same width appears.
3. Under Posts, turn on Hide like counts. Confirm that counts disappear while the Like buttons remain available. Under Profiles, toggle Hide date of birth and Hide date joined independently on a profile showing both dates. Hide the remaining fields and confirm the empty row disappears.
4. With **Minimal layout** and **Transparent Post button** on, switch X between light and dark modes. Check the main scrollbar and Post label. Open a media viewer and scroll the replies. The extra replies scrollbar should stay hidden.
5. Open a profile. Under **Profiles**, hide the user name, handle and header count one at a time. The name at the top should remain. Test **Hide profile search** with Minimal layout on and off. Only the search button in the profile header should disappear.
6. Turn off **Enable customizations**. The original page returns and your settings stay selected. Turn it back on and confirm your customizations return.
7. Open **Private by Design** from the popup or full settings page. The bundled policy opens in a new tab and works offline.

## Before review

Complete the [signed-in checks](validation.md#remaining-checks-before-chrome-web-store-submission). Confirm the version exceeds the last package uploaded for this item, including unpublished drafts. After upload, check the installation results, [listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) and existing distribution settings. The publisher can then [submit the update for review](https://developer.chrome.com/docs/webstore/update).
