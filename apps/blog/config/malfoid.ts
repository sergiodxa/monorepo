/**
 * Malfoid Stickers' App Store listing and the colours the browser chrome paints around its
 * pages. Every call to download reads the listing from here, and its id also drives the Safari
 * smart banner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The sticker pack's App Store listing; `id` is the numeric Apple ID App Store Connect assigns. */
export interface AppStoreListing {
	id: string | null;
}

/**
 * The pack's published App Store listing. Its id turns every download call into a link to the
 * listing and adds the `apple-itunes-app` smart banner; a `null` id shows "Coming soon" instead.
 */
export const APP_STORE: AppStoreListing = { id: "6839029134" };

/**
 * The listing's URL, or `null` until {@link APP_STORE} has an id.
 *
 * @param listing The listing to link, the configured one by default.
 * @returns The `apps.apple.com` URL of the listing.
 * @example appStoreUrl({ id: "6740000000" }) // "https://apps.apple.com/app/id6740000000"
 */
export function appStoreUrl(listing: AppStoreListing = APP_STORE): string | null {
	return listing.id ? `https://apps.apple.com/app/id${listing.id}` : null;
}

/**
 * The `theme-color` the browser tints its chrome with on the pack's pages: the cool silver-mint
 * ground and charcoal, the same grounds `resources/css/malfoid.css` paints the pages on.
 */
export const MALFOID_THEME_COLORS = { light: "#ECEEED", dark: "#202024" } as const;
