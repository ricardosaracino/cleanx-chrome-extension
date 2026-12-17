# CleanX 0.2.2 · Chrome Web Store update

Update the [existing CleanX listing](https://chromewebstore.google.com/detail/cleanx/mllbjmjfffdibcobaeegjickngeidhgj) in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole). The item ID is `mllbjmjfffdibcobaeegjickngeidhgj`.

## Submission files

Run `npm run package` and `npm run screenshots` from the project root. Both commands run locally.

| Dashboard field              | File                                                               |
| ---------------------------- | ------------------------------------------------------------------ |
| Package → Upload new package | `release/cleanx-0.2.2.zip`                                         |
| Store icon                   | `release/store-icon128.png`                                        |
| Screenshot 1 · Timeline      | [01-timeline.png](../assets/screenshots/store/01-timeline.png)     |
| Screenshot 2 · Distractions  | [02-counts.png](../assets/screenshots/store/02-counts.png)         |
| Screenshot 3 · Navigation    | [03-navigation.png](../assets/screenshots/store/03-navigation.png) |
| Screenshot 4 · Interface     | [04-interface.png](../assets/screenshots/store/04-interface.png)   |
| Screenshot 5 · Profile       | [05-profile.png](../assets/screenshots/store/05-profile.png)       |

The five [store screenshots](../assets/screenshots/store/) are 1280×800. The narrower [README images](../assets/screenshots/) and toolbar preview are for documentation. Keep `release/cleanx-0.2.2.zip.sha256` for local integrity checks.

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

Open CleanX from the Chrome toolbar. Changes apply automatically to open X tabs. Turn off Enable CleanX to pause and keep your choices, or use Reset defaults to clear them.

CleanX reads the X page in your browser to apply your choices. It saves preferences locally in Chrome and has no advertising or analytics. It never sends your browsing activity, profiles or posts to the developer.

CleanX works in desktop Chrome and is independent of X.

### What's new in 0.2.2

The updated dark settings panel groups controls into five sections. Timeline width now adjusts in 25-pixel steps, engagement counts have their own Distractions section and all Profile controls appear together. Open Private by design to read the privacy policy offline. Your saved preferences carry over, with no new permissions.

## Privacy practices

### Single purpose

Customize the layout and visible controls on X according to the user's preferences.

### Storage

CleanX saves preferences in Chrome's local extension storage so they persist across browser sessions and apply to all open X tabs. It does not sync settings across devices.

### Site access

The content script runs only on HTTPS pages at x.com, twitter.com and mobile.twitter.com. It checks the page address, tab title and page elements to apply the selected layout, navigation, count and profile settings as the page changes.

### Remote code

No. The extension bundles its scripts, styles, icons and fonts.

### Data use

Page content is processed in the tab. CleanX stores only local settings and does not send page content or browsing history to the developer or advertisers. Choosing Following or a default profile view can cause X to load content through its own controls. Review the dashboard disclosures and Limited Use certification against the [privacy policy](../PRIVACY.md).

### Privacy policy URL

Use `https://github.com/ricardosaracino/cleanx-chrome-extension/blob/main/PRIVACY.md` to link directly to the [CleanX privacy policy](../PRIVACY.md). The existing listing links to [docs/privacy-policy.md](https://github.com/ricardosaracino/cleanx-chrome-extension/blob/main/docs/privacy-policy.md). Check that the direct link opens while signed out before changing the dashboard URL.

## Test instructions for reviewers

1. Install CleanX and open its toolbar popup. On a fresh install, all customizations are off. No CleanX account is needed.
2. Open a signed-in X timeline in desktop Chrome. On a wide window, set Timeline width to 775px and enable Minimal layout. Open full settings and confirm the same width appears.
3. Under Distractions, turn on Like counts. Confirm that counts disappear while the Like buttons remain available. Under Profile, turn on Bio and visit a profile with a bio.
4. Turn off Enable CleanX. The original page returns and your settings stay selected. Turn it back on, then use Reset defaults to clear your choices.
5. Open Private by design from the popup or full settings page. The bundled policy opens in a new tab and works offline.

## Before review

Complete the [signed-in checks](validation.md#remaining-checks-before-chrome-web-store-submission). Confirm 0.2.2 is higher than the last package uploaded for this item, including unpublished drafts. After upload, check the installation results, [listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) and existing distribution settings. The publisher can then [submit the update for review](https://developer.chrome.com/docs/webstore/update).
