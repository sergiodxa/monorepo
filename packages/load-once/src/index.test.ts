/**
 * Tests for the shared value: one load for everyone who waits, what stays afterwards, and what the
 * next caller gets after a failure, a cleared value or a replaced one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, expectTypeOf, test, vi } from "vitest";

import { loadOnce } from "./index.js";

describe("loading", () => {
	test("waits for the first call, then runs once for everyone", async () => {
		let load = vi.fn(async () => "pages");
		let pages = loadOnce(load);
		expect(load).not.toHaveBeenCalled();

		expect(await Promise.all([pages(), pages()])).toEqual(["pages", "pages"]);
		expect(await pages()).toBe("pages");
		expect(load).toHaveBeenCalledTimes(1);
	});

	test("accepts a load that answers without a promise", async () => {
		let pages = loadOnce(() => "pages");
		expectTypeOf(pages()).toEqualTypeOf<Promise<string>>();
		expect(await pages()).toBe("pages");
	});

	test("keeps undefined like any other value", async () => {
		let load = vi.fn(async () => undefined);
		let nothing = loadOnce(load);
		await nothing();
		await nothing();
		expect(load).toHaveBeenCalledTimes(1);
	});
});

describe("failing", () => {
	test.each([
		["rejects", () => Promise.reject(new Error("offline"))],
		[
			"throws",
			() => {
				throw new Error("offline");
			},
		],
	])("a load that %s fails everyone waiting, and the next call loads again", async (_, fail) => {
		let load = vi.fn<() => Promise<string>>().mockImplementationOnce(fail);
		load.mockResolvedValue("pages");
		let pages = loadOnce(load);

		let waiting = await Promise.allSettled([pages(), pages()]);
		expect(waiting.map((one) => one.status)).toEqual(["rejected", "rejected"]);
		expect(load).toHaveBeenCalledTimes(1);
		expect(await pages()).toBe("pages");
	});

	test("rethrows exactly what the load threw", async () => {
		let reason = { code: "offline" };
		let pages = loadOnce(() => Promise.reject(reason));
		await expect(pages()).rejects.toBe(reason);
	});
});

describe("keep", () => {
	test("answers a value it does not keep to everyone waiting, then loads again", async () => {
		let load = vi.fn(async () => load.mock.calls.length);
		let count = loadOnce(load, { keep: (value) => value > 1 });

		expect(await Promise.all([count(), count()])).toEqual([1, 1]);
		expect(await count()).toBe(2);
		expect(await count()).toBe(2);
	});

	test("fails the call when it throws", async () => {
		let pages = loadOnce(() => "pages", {
			keep() {
				throw new Error("unreadable");
			},
		});
		await expect(pages()).rejects.toThrow("unreadable");
	});
});

describe("set and clear", () => {
	test("set answers later calls without loading", async () => {
		let load = vi.fn(async () => "old");
		let pages = loadOnce(load);
		pages.set("new");
		expect(await pages()).toBe("new");
		expect(load).not.toHaveBeenCalled();
	});

	test("set during a load wins over what the load answers", async () => {
		let started = Promise.withResolvers<string>();
		let pages = loadOnce(() => started.promise);
		let waiting = pages();
		pages.set("new");
		started.resolve("old");

		expect(await waiting).toBe("old");
		expect(await pages()).toBe("new");
	});

	test("clear makes the next call load again", async () => {
		let load = vi.fn(async () => load.mock.calls.length);
		let count = loadOnce(load);
		await count();
		count.clear();
		expect(await count()).toBe(2);
	});
});
