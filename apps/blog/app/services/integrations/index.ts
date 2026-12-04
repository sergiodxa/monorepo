/**
 * The read side of the blog's integrations: what a page imports to draw the author's AniList and
 * Apple Music snapshots. Each read answers `null` until a sync has stored something, so a page
 * omits the widget rather than drawing an empty one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { AniList } from "~/app/services/integrations/anilist";
export type { AppleMusic } from "~/app/services/integrations/apple-music";

export { readAniList } from "~/app/services/integrations/anilist";
export { readAppleMusic } from "~/app/services/integrations/apple-music";
