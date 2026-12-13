/**
 * Malfoid Puzzle's App Store listing and the colours the browser chrome paints around its
 * pages. Every call to download reads the listing from here, so the pages switch from "Coming
 * soon" to Apple's badge, and gain the Safari smart banner, by flipping `live`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The game's App Store listing, as App Store Connect assigned it. */
export interface PuzzleListing {
	/** The numeric Apple ID. */
	id: string;
	/**
	 * Whether the listing is downloadable today. Until Apple releases the app the listing's URL
	 * answers 404, so the pages show a "Coming soon" note instead of a link.
	 */
	live: boolean;
}

/** The listing: reserved in App Store Connect, not yet released. */
export const PUZZLE_APP_STORE: PuzzleListing = { id: "6845785007", live: false };

/**
 * The listing's URL once it is live, so no page links a listing that answers 404.
 *
 * @param listing The listing to link, the configured one by default.
 * @returns The `apps.apple.com` URL, or `null` before release.
 * @example puzzleAppStoreUrl({ id: "6845785007", live: true }) // "https://apps.apple.com/app/id6845785007"
 */
export function puzzleAppStoreUrl(listing: PuzzleListing = PUZZLE_APP_STORE): string | null {
	return listing.live ? `https://apps.apple.com/app/id${listing.id}` : null;
}

/** The `theme-color` the browser tints its chrome with: the emerald the pages fade down from. */
export const PUZZLE_THEME_COLORS = { light: "#DDE9E1", dark: "#0F3A2D" } as const;
