/**
 * The profile pictures this server hosts, one R2 object per account under a key that never
 * changes, so a replacement overwrites the picture before it and nothing is left behind. One
 * waiting for its check is kept apart, under the moment it was uploaded.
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

/** A picture waiting for its check: what its owner sees, and the file exactly as they sent it. */
export interface WaitingAvatar {
	picture: Uint8Array<ArrayBuffer>;
	file: Uint8Array<ArrayBuffer>;
}

function waitingPrefix(subjectId: string): string {
	return `waiting/${subjectId}/`;
}

function waitingKeys(subjectId: string, uploadedAt: number) {
	let key = `${waitingPrefix(subjectId)}${uploadedAt}`;
	return { picture: `${key}/picture`, file: `${key}/file` };
}

/** Keeps a picture aside until it is checked. */
export async function storeWaitingAvatar(
	subjectId: string,
	uploadedAt: number,
	{ picture, file }: WaitingAvatar,
): Promise<void> {
	let keys = waitingKeys(subjectId, uploadedAt);
	await Promise.all([
		env.AVATARS.put(keys.picture, picture, { httpMetadata: { contentType: AVATAR_CONTENT_TYPE } }),
		env.AVATARS.put(keys.file, file),
	]);
}

/** Reads a waiting picture whole, or `null` when it is gone. */
export async function readWaitingAvatar(
	subjectId: string,
	uploadedAt: number,
): Promise<WaitingAvatar | null> {
	let keys = waitingKeys(subjectId, uploadedAt);
	let [picture, file] = await Promise.all([
		env.AVATARS.get(keys.picture),
		env.AVATARS.get(keys.file),
	]);
	if (!picture || !file) return null;
	return {
		picture: new Uint8Array(await picture.arrayBuffer()),
		file: new Uint8Array(await file.arrayBuffer()),
	};
}

/** Opens what the owner of a waiting picture sees, or `null` when it is gone. */
export async function openWaitingAvatar(
	subjectId: string,
	uploadedAt: number,
): Promise<ReadableStream | null> {
	let object = await env.AVATARS.get(waitingKeys(subjectId, uploadedAt).picture);
	return object?.body ?? null;
}

/** Deletes one waiting picture. */
export async function deleteWaitingAvatar(subjectId: string, uploadedAt: number): Promise<void> {
	let { picture, file } = waitingKeys(subjectId, uploadedAt);
	await env.AVATARS.delete([picture, file]);
}

/**
 * Deletes every waiting picture of an account, however many uploads left one.
 *
 * @param except - The upload to keep.
 */
export async function deleteWaitingAvatars(subjectId: string, except?: number): Promise<void> {
	let { objects } = await env.AVATARS.list({ prefix: waitingPrefix(subjectId) });
	let kept = except === undefined ? [] : Object.values(waitingKeys(subjectId, except));
	let keys = objects.flatMap(({ key }) => (kept.includes(key) ? [] : [key]));
	if (keys.length > 0) await env.AVATARS.delete(keys);
}
