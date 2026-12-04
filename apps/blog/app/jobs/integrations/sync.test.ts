/**
 * Tests for one provider's turn in `integrations.sync`: a failure records its error and keeps
 * when the provider last succeeded, a success clears the error, and a sync with nothing to read
 * with records nothing, so one provider's state never leaks into another's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryCache } from "@sdxc/cache/memory";
import { failure, success } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { runProvider } from "~/app/jobs/integrations/sync";
import { NEVER_SYNCED, readSyncStatus } from "~/app/services/integrations/snapshot";

describe("runProvider", () => {
	test("records a success, then a failure that keeps the last success", async () => {
		let cache = new MemoryCache();

		let first = await runProvider(cache, "anilist", async () => success({}));
		expect(first).toEqual({ outcome: "synced", error: null });
		let synced = await readSyncStatus(cache, "anilist");
		expect(synced.lastError).toBeNull();
		expect(synced.lastSuccessAt).toBe(synced.lastAttemptAt);

		let second = await runProvider(cache, "anilist", async () =>
			failure(new Error("AniList answered 500")),
		);
		expect(second).toEqual({ outcome: "failed", error: "AniList answered 500" });
		let failed = await readSyncStatus(cache, "anilist");
		expect(failed.lastError).toBe("AniList answered 500");
		expect(failed.lastSuccessAt).toBe(synced.lastSuccessAt);
	});

	test("turns a thrown error into a recorded failure", async () => {
		let cache = new MemoryCache();

		let report = await runProvider(cache, "apple-music", () => Promise.reject(new Error("boom")));

		expect(report).toEqual({ outcome: "failed", error: "boom" });
		expect((await readSyncStatus(cache, "apple-music")).lastError).toBe("boom");
	});

	test("records nothing for a provider with nothing to read with", async () => {
		let cache = new MemoryCache();

		let report = await runProvider(cache, "apple-music", async () => success(null));

		expect(report.outcome).toBe("skipped");
		expect(await readSyncStatus(cache, "apple-music")).toEqual(NEVER_SYNCED);
		expect(await readSyncStatus(cache, "anilist")).toEqual(NEVER_SYNCED);
	});
});
