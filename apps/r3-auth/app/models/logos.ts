/**
 * The app logos this server hosts, one R2 object per client under a key that never changes, so
 * a replacement overwrites the logo before it. They share the pictures' bucket, where the
 * `logos/` prefix keeps the two apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { env } from "cloudflare:workers";

/** The one format logos are kept in, whatever was uploaded. */
export const LOGO_CONTENT_TYPE = "image/webp";

/** A stored logo ready to serve. `body` is `null` when the reader already holds this version. */
export interface StoredLogo {
	etag: string;
	body: ReadableStream | null;
}

function logoKey(clientId: string): string {
	return `logos/${clientId}`;
}

/** Stores a client's logo, replacing the one it had. */
export async function storeLogo(clientId: string, logo: Uint8Array<ArrayBuffer>): Promise<void> {
	await env.AVATARS.put(logoKey(clientId), logo, {
		httpMetadata: { contentType: LOGO_CONTENT_TYPE },
	});
}

/** Deletes a client's logo; a client without one is left as it is. */
export async function deleteLogo(clientId: string): Promise<void> {
	await env.AVATARS.delete(logoKey(clientId));
}

/**
 * Reads a client's logo, or `null` when the bucket holds none.
 *
 * @param ifNoneMatch - The request's `If-None-Match`, so a version the reader holds is not sent again.
 */
export async function readLogo(
	clientId: string,
	ifNoneMatch: string | null,
): Promise<StoredLogo | null> {
	let object = await env.AVATARS.get(logoKey(clientId), {
		onlyIf: new Headers(ifNoneMatch ? { "If-None-Match": ifNoneMatch } : {}),
	});
	if (!object) return null;
	return { etag: object.httpEtag, body: "body" in object ? object.body : null };
}
