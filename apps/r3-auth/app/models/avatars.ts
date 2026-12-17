/**
 * The profile pictures this server hosts, one R2 object per account under a key that never
 * changes, so a replacement overwrites the picture before it and nothing is left behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { env } from "cloudflare:workers";

/** The one format pictures are kept in, whatever was uploaded. */
export const AVATAR_CONTENT_TYPE = "image/webp";

/** A stored picture ready to serve. `body` is `null` when the reader already holds this version. */
export interface StoredAvatar {
	etag: string;
	body: ReadableStream | null;
}

function avatarKey(subjectId: string): string {
	return `avatars/${subjectId}`;
}

/** Stores an account's picture, replacing the one it had. */
export async function storeAvatar(
	subjectId: string,
	picture: Uint8Array<ArrayBuffer>,
): Promise<void> {
	await env.AVATARS.put(avatarKey(subjectId), picture, {
		httpMetadata: { contentType: AVATAR_CONTENT_TYPE },
	});
}

/**
 * Stores a picture only while the account has none, decided by the bucket itself, so it can
 * never replace one stored a moment before.
 *
 * @returns The stored version's tag for {@link deleteAvatarVersion}, or `null` when the account already had a picture.
 */
export async function storeFirstAvatar(
	subjectId: string,
	picture: Uint8Array<ArrayBuffer>,
): Promise<string | null> {
	let stored = await env.AVATARS.put(avatarKey(subjectId), picture, {
		httpMetadata: { contentType: AVATAR_CONTENT_TYPE },
		onlyIf: { etagDoesNotMatch: "*" },
	});
	return stored?.etag ?? null;
}

/** Deletes an account's picture; an account without one is left as it is. */
export async function deleteAvatar(subjectId: string): Promise<void> {
	await env.AVATARS.delete(avatarKey(subjectId));
}

/** Deletes the picture only while it is still the version `etag` names. */
export async function deleteAvatarVersion(subjectId: string, etag: string): Promise<void> {
	let current = await env.AVATARS.head(avatarKey(subjectId));
	if (current?.etag === etag) await deleteAvatar(subjectId);
}

/**
 * Reads an account's picture, or `null` when the bucket holds none.
 *
 * @param ifNoneMatch - The request's `If-None-Match`, so a version the reader holds is not sent again.
 */
export async function readAvatar(
	subjectId: string,
	ifNoneMatch: string | null,
): Promise<StoredAvatar | null> {
	let object = await env.AVATARS.get(avatarKey(subjectId), {
		onlyIf: new Headers(ifNoneMatch ? { "If-None-Match": ifNoneMatch } : {}),
	});
	if (!object) return null;
	return { etag: object.httpEtag, body: "body" in object ? object.body : null };
}
