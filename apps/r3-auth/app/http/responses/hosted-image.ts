/**
 * What this server says about a picture or logo it answers with: any site may show it, its type
 * is only what is declared, and how long a browser may keep it. Both image routes ask here, so
 * they keep the same promises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A copy lasts five minutes, so a change at an address without a version shows up soon. */
export const IMAGE_HEADERS = {
	"Cache-Control": "public, max-age=300",
	"Cross-Origin-Resource-Policy": "cross-origin",
	"X-Content-Type-Options": "nosniff",
};

/**
 * The headers of an uploaded file. A browser keeps it for good when the address names the version
 * being sent, since a new upload gets an address of its own. An address naming another version
 * still answers with the current file, and is asked for again after five minutes.
 *
 * @param url - The address asked for, whose `v` is the version it names.
 * @param uploadedAt - When the file being sent was uploaded.
 */
export function uploadedImageHeaders(url: URL, uploadedAt: number): Record<string, string> {
	if (url.searchParams.get("v") !== String(uploadedAt)) return IMAGE_HEADERS;
	return { ...IMAGE_HEADERS, "Cache-Control": "public, max-age=31536000, immutable" };
}
