/**
 * Covers from outside catalogues served under the house's own path, where the edge keeps each
 * one for a year after its first request; pages link that path, and only an allowlisted
 * catalogue path maps back to an image the route will fetch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import routes from "~/routes/web";

/** Where AniList serves its covers; a key is the path below it, under `anilist/`. */
const ANILIST_ORIGIN = "https://s4.anilist.co/file/anilistcdn/";

/**
 * The only keys the route answers for: an AniList cover image. Anything else is refused, so
 * the route can never be pointed at another host or path.
 */
const ANILIST_KEY =
	/^anilist\/media\/(?:anime|manga)\/cover\/(?:extraLarge|large|medium)\/[\w-]+\.(?:jpe?g|png|webp|gif)$/;

/**
 * The house's key for a catalogue cover URL, or `null` for a URL the route does not serve.
 *
 * @param url The cover URL a snapshot recorded.
 */
export function coverKey(url: string): string | null {
	if (!url.startsWith(ANILIST_ORIGIN)) return null;
	let key = `anilist/${url.slice(ANILIST_ORIGIN.length)}`;
	return ANILIST_KEY.test(key) ? key : null;
}

/**
 * The catalogue URL a key stands for, or `null` for a key the route refuses.
 *
 * @param key A key from the cover route's path.
 */
export function originOf(key: string): string | null {
	if (!ANILIST_KEY.test(key)) return null;
	return ANILIST_ORIGIN + key.slice("anilist/".length);
}

/**
 * Where a page links a cover: the house's path for a catalogue cover, else the URL as given.
 *
 * @param url The cover URL a snapshot recorded.
 */
export function coverHref(url: string): string {
	let key = coverKey(url);
	return key === null ? url : routes.covers.href({ path: key });
}
