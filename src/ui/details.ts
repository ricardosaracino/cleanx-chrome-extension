import type { BooleanKey } from '../shared/settings.ts';

const postCount = (metric: string) => `Hide the number of ${metric} on each post.`;

export const switchDetails: Record<BooleanKey, string> = {
  minimalLayout: 'Center the feed and hide the right sidebar.',
  openSans: 'Use Open Sans font for text on X.',

  centerNavigation: 'Center the menu and account together in the sidebar.',
  hideLogo: 'Hide the X logo above the sidebar menu.',
  hideAccountButton: 'Hide your avatar and account menu in the sidebar.',
  hideMore: 'Hide the More menu in the sidebar.',

  hideUnreadBadge: 'Hide unread dots and counts on navigation icons.',
  hideTrends: 'Hide trending topics in the sidebar and on Home.',
  hideSuggestions: 'Hide recommended accounts in the feed and sidebar.',
  hideTimelineTabs: 'Hide the For You, Following, and list tabs on Home.',
  hideTimelineBorders: 'Hide the lines along the sides of the feed.',
  hidePostBorders: 'Hide the lines between posts.',
  hideGrokDrawer: 'Hide the floating Grok shortcut.',
  hideGrokSummaries: 'Hide Grok summary buttons on posts and profiles.',
  hideSearch: 'Hide the search bar in the right sidebar.',
  transparentSearch: 'Remove the background from the sidebar search bar.',
  hidePostButton: 'Hide the shortcut for writing a new post.',
  transparentPostButton: 'Show “Post” in black or white to match the X theme.',
  hideTitleNotifications: 'Hide the unread count in the browser tab.',

  hideViewCount: postCount('views'),
  hideReplyCount: postCount('replies'),
  hideRepostCount: postCount('reposts'),
  hideLikeCount: postCount('likes'),
  hideBookmarkCount: postCount('bookmarks'),
  hidePromoted: 'Hide sponsored posts in the feed.',
  hideBoostButton: 'Hide the Boost button beside the post menu.',

  hideVerificationBanner: 'Hide the prompt to get verified on profiles.',
  hideProfileName: 'Hide the display name and badges below the profile photo.',
  hideProfileHandle: 'Hide the @username below the display name.',
  hideProfileHeaderCount: 'Hide the post or media count under the name at the top of a profile.',
  hideProfileSearch: 'Hide the search button at the top of profiles.',
  hideParodyLabel: 'Hide the “Parody account” label and mask icon.',
  hideBio: 'Hide the bio and its translation on profiles.',
  hideProfessionalCategory: 'Hide the category on professional profiles.',
  hideLocation: 'Hide the location on profiles.',
  hideWebsite: 'Hide the website link on profiles.',
  hideProfileBirthdate: 'Hide the birthday on profiles.',
  hideProfileJoinDate: 'Hide the date each account joined X.',
  hideFollowCount: 'Hide the links and counts for followers and following.',
  hideAffiliates: 'Hide the affiliate count and link on profiles.',
  hideMutualFollowers: 'Hide people you follow who also follow this account.',
  hideProfileCommunities: 'Hide the Communities heading and cards above the profile tabs.',
};
