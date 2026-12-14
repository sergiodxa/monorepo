/**
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { getTimestamp } from "./v7.js";

import { assertUUID, isUUID } from "./index.js";

/** Loads a fresh copy of the module, so each test starts from an unset clock. */
async function load() {
	vi.resetModules();
	let { generateUUID } = await import("./v7.js");
	return generateUUID;
}

/** Reads the 48-bit millisecond timestamp a UUIDv7 starts with. */
function timestampOf(id: string) {
	return Number.parseInt(id.replace(/-/g, "").slice(0, 12), 16);
}

/** Reads the 12-bit counter stored in `rand_a`. */
function counterOf(id: string) {
	return Number.parseInt(id.replace(/-/g, "").slice(13, 16), 16);
}

describe("generateUUID", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(1_000_000_000_000);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test("returns a valid UUID", async () => {
		let generateUUID = await load();

		expect(isUUID(generateUUID())).toBe(true);
	});

	test("carries version 7 and the RFC 9562 variant", async () => {
		let generateUUID = await load();
		let id = generateUUID();

		expect(id[14]).toBe("7");
		expect(["8", "9", "a", "b"]).toContain(id[19]);
	});

	test("encodes the current time in its first 48 bits", async () => {
		let generateUUID = await load();

		expect(timestampOf(generateUUID())).toBe(1_000_000_000_000);
	});

	test("sorts by millisecond of generation", async () => {
		let generateUUID = await load();
		let first = generateUUID();

		vi.setSystemTime(1_000_000_000_001);
		let second = generateUUID();

		expect(first < second).toBe(true);
	});

	test("sorts in call order within a single millisecond", async () => {
		let generateUUID = await load();
		let ids = Array.from({ length: 1000 }, () => generateUUID());

		expect([...ids].sort()).toEqual(ids);
		expect(new Set(ids.map(timestampOf))).toEqual(new Set([1_000_000_000_000]));
	});

	test("starts each millisecond's counter in its lower half", async () => {
		let generateUUID = await load();

		expect(counterOf(generateUUID())).toBeLessThanOrEqual(0x7ff);
	});

	test("advances the timestamp by one millisecond when the counter is exhausted", async () => {
		let generateUUID = await load();
		let firstTs = timestampOf(generateUUID());
		let advancedTs = firstTs;
		for (let index = 0; index < 5000 && advancedTs === firstTs; index++) {
			advancedTs = timestampOf(generateUUID());
		}

		expect(advancedTs).toBe(firstTs + 1);
	});

	test("keeps the v7 shape and stays unique across many pool refills", async () => {
		let generateUUID = await load();
		let ids: string[] = [];
		for (let index = 0; index < 20_000; index++) {
			if (index % 3000 === 0) vi.advanceTimersByTime(1);
			ids.push(generateUUID());
		}

		for (let id of ids) {
			expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
		}
		expect(new Set(ids).size).toBe(ids.length);
		expect([...ids].sort()).toEqual(ids);
	});

	test("pads a timestamp shorter than 48 bits with zeros", async () => {
		vi.setSystemTime(0x1234);
		let generateUUID = await load();

		expect(generateUUID().slice(0, 14)).toBe("00000000-1234-");
	});

	test("writes the counter in the digits after the version", async () => {
		let generateUUID = await load();
		let first = generateUUID();
		let second = generateUUID();

		expect(counterOf(second)).toBe(counterOf(first) + 1);
		expect(second.slice(0, 14)).toBe(first.slice(0, 14));
	});

	test("keeps sorting after the clock moves backwards", async () => {
		let generateUUID = await load();
		let first = generateUUID();

		vi.setSystemTime(999_999_999_000);
		let second = generateUUID();

		expect(first < second).toBe(true);
		expect(timestampOf(second)).toBe(1_000_000_000_000);
	});
});

describe(getTimestamp.name, () => {
	test("reads the millisecond a value was generated in", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(1_700_000_000_123);
		let generateUUID = await load();
		let id = generateUUID();
		vi.useRealTimers();

		expect(getTimestamp(id)).toBe(1_700_000_000_123);
	});

	test("reads the first 48 bits of a fixed value", () => {
		let id = "019a6f3e-5c21-7a4b-9d3e-8f1a2b3c4d5e";
		assertUUID(id);

		expect(getTimestamp(id)).toBe(0x019a6f3e5c21);
	});
});
