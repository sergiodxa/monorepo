/**
 * What this server says about a picture or logo it answers with: any site may show it, its type
 * is only what is declared, and how long a browser and Cloudflare may keep it. Both image routes
 * ask here, so they keep the same promises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CacheTag } from "@sdxc/workers-cache";

import {
	cacheTag,
	CACHE_TAG_HEADER,
	CLOUDFLARE_CDN_CACHE_CONTROL_HEADER,
} from "@sdxc/workers-cache";

/** A browser's copy lasts five minutes, so a change shows up soon at an address with no version. */
export const IMAGE_HEADERS = {
	"Cache-Control": "public, max-age=300",
	"Cross-Origin-Resource-Policy": "cross-origin",
	"X-Content-Type-Options": "nosniff",
};

/** One day, which is how long a copy outlives a change when clearing it failed. */
const SHARED_DAY = "public, max-age=86400";

/** For an address that names the version it answers with, whose content never changes. */
const FOR_GOOD = "public, max-age=31536000, immutable";

/**
 * The headers of an image that belongs to someone. Cloudflare keeps it a day and is told when it
 * changes, so most visitors are answered without running this server.
 *
 * @param tag - The owner's tag, which a change clears.
 */
export function sharedImageHeaders(tag: CacheTag): Record<string, string> {
	return {
		...IMAGE_HEADERS,
		[CLOUDFLARE_CDN_CACHE_CONTROL_HEADER]: SHARED_DAY,
		[CACHE_TAG_HEADER]: cacheTag([tag]),
	};
}

/**
 * The headers of an uploaded file. A copy is kept for good when the address names the version
 * being sent, since a new upload gets an address of its own. An address naming another version
 * still answers with the current file, for as long as one with no version.
 *
 * @param url - The address asked for, whose `v` is the version it names.
 * @param uploadedAt - When the file being sent was uploaded.
 * @param tag - The owner's tag, which removing the file clears.
 */
export function uploadedImageHeaders(
	url: URL,
	uploadedAt: number,
	tag: CacheTag,
): Record<string, string> {
	let headers = sharedImageHeaders(tag);
	if (url.searchParams.get("v") !== String(uploadedAt)) return headers;
	return {
		...headers,
		"Cache-Control": FOR_GOOD,
		[CLOUDFLARE_CDN_CACHE_CONTROL_HEADER]: FOR_GOOD,
	};
}
