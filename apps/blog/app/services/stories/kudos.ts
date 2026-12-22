/**
 * Giving a chapter kudos without an account: who a reader is, kept only as a hash of their
 * own per chapter, and the caps that stop one network from stuffing a count while leaving room
 * for everyone behind a shared address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Hex, hmac } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";
import { gte } from "remix/data-table";

import type { BlogModels } from "~/app/models";

/** Kudos one network can give one chapter: room for a school or a phone carrier's shared address. */
export const NETWORK_CHAPTER_CAP = 30;

/** Kudos one network can give across every chapter within a day. */
export const NETWORK_DAY_CAP = 300;

/** The window {@link NETWORK_DAY_CAP} counts over, in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Who is asking, by whatever identifies them; a reader with neither has given no kudos yet. */
export interface KudosReader {
	/** The signed-in reader's id. */
	userId: string | null;
	/** The random token in the reader's cookie. */
	token: string | null;
}

/** A keyed hash as hex. */
async function keyedHash(key: string, value: string): Promise<string> {
	let signed = await hmac.sign(key, value);
	if (isFailure(signed)) throw signed.error;
	return Hex.encode(signed.data);
}

/**
 * The hashes a reader's kudos may be stored under, the account's first. A reader who gave
 * kudos before signing in keeps them, since both of their identities are looked up.
 *
 * @param secret The key, held by the Worker.
 * @param chapterId The chapter, part of the key so hashes differ from one chapter to the next.
 * @param reader Who is asking.
 */
export function voterHashes(
	secret: string,
	chapterId: string,
	reader: KudosReader,
): Promise<Array<string>> {
	let identities: Array<string> = [];
	if (reader.userId !== null) identities.push(`user:${reader.userId}`);
	if (reader.token !== null) identities.push(`reader:${reader.token}`);
	return Promise.all(
		identities.map((identity) => keyedHash(`kudos:${chapterId}:${secret}`, identity)),
	);
}

/**
 * Gives a chapter the reader's kudos, once however often it is asked.
 *
 * @param models The request's models.
 * @param kudos The chapter, the reader's hashes, and the network they come from.
 * @param secret The key the network is hashed with.
 * @param now The moment, stored with the kudos.
 * @returns Whether the chapter has the reader's kudos; `false` when their network met a cap.
 */
export async function giveKudos(
	models: BlogModels,
	kudos: { chapterId: string; hashes: ReadonlyArray<string>; network: string },
	secret: string,
	now: Date,
): Promise<boolean> {
	let [voter] = kudos.hashes;
	if (voter === undefined) return false;
	if (await models.storyKudos.givenBy(kudos.chapterId, kudos.hashes)) return true;

	let month = now.toISOString().slice(0, 7);
	let ip = await keyedHash(`kudos-network:${month}:${secret}`, kudos.network);
	let dayAgo = new Date(now.getTime() - DAY_MS).toISOString();
	let [onChapter, today] = await Promise.all([
		models.storyKudos.query().where({ chapter_id: kudos.chapterId, ip_hash: ip }).count(),
		models.storyKudos.query().where({ ip_hash: ip }).where(gte("created_at", dayAgo)).count(),
	]);
	if (onChapter >= NETWORK_CHAPTER_CAP || today >= NETWORK_DAY_CAP) return false;

	await models.storyKudos.give({
		chapter_id: kudos.chapterId,
		voter_hash: voter,
		ip_hash: ip,
		created_at: now.toISOString(),
	});
	return true;
}
