/**
 * Tests `GET /health` through the real router: the report is `application/health+json`,
 * and a KV namespace the host cannot read turns the report into a `503`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cache } from "@sdxc/cache";

import { CacheError } from "@sdxc/cache";
import { MemoryCache } from "@sdxc/cache/memory";
import { parseHealth } from "@sdxc/health";
import { failure, unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test, vi } from "vitest";

/** The cache the `cache` probe reads, replaced per test. */
let cache: Cache = new MemoryCache();

vi.doMock("~/app/initializers/cache", () => ({ siteCache: () => cache }));

let { fetchApp } = await import("~/app/test/router");

beforeEach(() => {
	cache = new MemoryCache();
});

/** A cache whose namespace cannot be reached, the way a broken KV binding answers. */
class UnreachableCache extends MemoryCache {
	override async read() {
		return failure(new CacheError("KV refused the read", { code: "unavailable", key: "health" }));
	}
}

describe("GET /health", () => {
	test("passes when the cache answers", async () => {
		let response = await fetchApp("/health");
		let body = unwrap(parseHealth(await response.text()));

		expect(response.status).toBe(200);
		expect(body.status).toBe("pass");
		expect(body.serviceId).toBe("sdxc-demos");
	});

	test("fails with a 503 when the cache cannot be read", async () => {
		cache = new UnreachableCache();

		let response = await fetchApp("/health");
		let body = unwrap(parseHealth(await response.text()));

		expect(response.status).toBe(503);
		expect(body.status).toBe("fail");
	});
});
