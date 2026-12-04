/**
 * Tests integration snapshots against the real `CACHE` binding inside workerd: a snapshot is
 * found again under its key, carries no expiration so a page keeps the last good data however
 * long a provider stays down, and a stored value of the wrong shape reads as missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { isSuccess } from "@sdxc/result";
import { env } from "cloudflare:test";
import * as s from "remix/data-schema";
import { beforeEach, describe, expect, test } from "vitest";

import {
	readSnapshot,
	readSyncStatus,
	recordSyncStatus,
	snapshotKey,
	statusKey,
	writeSnapshot,
} from "~/app/services/integrations/snapshot";

/** The prefix every AniList key in these tests starts with. */
const PREFIX = "integrations:anilist:";

/** The item shape the tests store. */
const ITEMS = s.array(s.object({ id: s.number() }));

beforeEach(async () => {
	let listed = await env.CACHE.list({ prefix: PREFIX });
	await Promise.all(listed.keys.map((key) => env.CACHE.delete(key.name)));
});

describe("integration snapshots on KV", () => {
	test("reads back what was written, with no expiration on the key", async () => {
		let cache = new WorkerKVCache(env.CACHE);
		let syncedAt = new Date("2025-12-01T12:00:00Z");

		let written = await writeSnapshot(cache, "anilist", "anime-watching", [{ id: 1 }], syncedAt);
		expect(isSuccess(written)).toBe(true);

		let read = await readSnapshot(new WorkerKVCache(env.CACHE), "anilist", "anime-watching", ITEMS);
		expect(read).toEqual({ version: 1, syncedAt: "2025-12-01T12:00:00.000Z", data: [{ id: 1 }] });

		let listed = await env.CACHE.list({ prefix: snapshotKey("anilist", "anime-watching") });
		expect(listed.keys).toHaveLength(1);
		expect(listed.keys[0]?.expiration).toBeUndefined();
	});

	test("reads a missing, unparsable or mis-shaped snapshot as null", async () => {
		let cache = new WorkerKVCache(env.CACHE);
		expect(await readSnapshot(cache, "anilist", "anime-completed", ITEMS)).toBeNull();

		await env.CACHE.put(snapshotKey("anilist", "anime-completed"), "{not json");
		expect(await readSnapshot(cache, "anilist", "anime-completed", ITEMS)).toBeNull();

		await env.CACHE.put(
			snapshotKey("anilist", "anime-completed"),
			JSON.stringify({ version: 1, syncedAt: "2025-12-01T12:00:00.000Z", data: [{ id: "1" }] }),
		);
		expect(await readSnapshot(cache, "anilist", "anime-completed", ITEMS)).toBeNull();
	});

	test("keeps a status under its own key, without an expiration", async () => {
		let cache = new WorkerKVCache(env.CACHE);
		await recordSyncStatus(cache, "anilist", new Error("AniList answered 500"));

		let status = await readSyncStatus(new WorkerKVCache(env.CACHE), "anilist");
		expect(status.lastError).toBe("AniList answered 500");
		expect(status.lastSuccessAt).toBeNull();

		let listed = await env.CACHE.list({ prefix: statusKey("anilist") });
		expect(listed.keys[0]?.expiration).toBeUndefined();
	});
});
