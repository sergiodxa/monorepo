/**
 * Tests for `createSlicer`: a slice ends by the clock or by the pixel count, `Infinity` never
 * yields, an aborted signal fails with `"aborted"`, and yielding prefers `scheduler.yield()`,
 * then one shared `MessageChannel`, then `setTimeout`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ImageError } from "./image.js";
import { createSlicer } from "./slicer.js";

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("due", () => {
	test("turns true once the pixels reach budget times pixelsPerMs", () => {
		vi.spyOn(performance, "now").mockReturnValue(1000);
		let slicer = createSlicer("jpeg", { budget: 8, pixelsPerMs: 100 });
		expect(slicer.due(400)).toBe(false);
		expect(slicer.due(399)).toBe(false);
		expect(slicer.due(1)).toBe(true);
	});

	test("defaults to 8 ms at 20 000 pixels per ms", () => {
		vi.spyOn(performance, "now").mockReturnValue(1000);
		let slicer = createSlicer("jpeg");
		expect(slicer.due(159_999)).toBe(false);
		expect(slicer.due(1)).toBe(true);
	});

	test("turns true once the clock shows the budget spent", () => {
		let now = vi.spyOn(performance, "now").mockReturnValue(1000);
		let slicer = createSlicer("png", { budget: 5 });
		now.mockReturnValue(1004.9);
		expect(slicer.due(1)).toBe(false);
		now.mockReturnValue(1005);
		expect(slicer.due(1)).toBe(true);
	});

	test("never turns true with an infinite budget", () => {
		let now = vi.spyOn(performance, "now").mockReturnValue(0);
		let slicer = createSlicer("png", { budget: Infinity });
		now.mockReturnValue(1e9);
		expect(slicer.due(Number.MAX_SAFE_INTEGER)).toBe(false);
	});

	test("turns true as soon as the signal aborts, even with an infinite budget", () => {
		let controller = new AbortController();
		let slicer = createSlicer("png", { budget: Infinity, signal: controller.signal });
		expect(slicer.due(1)).toBe(false);
		controller.abort();
		expect(slicer.due(0)).toBe(true);
	});
});

describe("yield", () => {
	test("starts a new slice: the clock and the pixel count reset", async () => {
		let now = vi.spyOn(performance, "now").mockReturnValue(0);
		let slicer = createSlicer("png", { budget: 8, pixelsPerMs: 10 });
		expect(slicer.due(80)).toBe(true);
		now.mockReturnValue(50);
		expect(isSuccess(await slicer.yield())).toBe(true);
		expect(slicer.due(79)).toBe(false);
		now.mockReturnValue(57);
		expect(slicer.due(0)).toBe(false);
		now.mockReturnValue(58);
		expect(slicer.due(0)).toBe(true);
	});

	test("fails with aborted and the signal's reason before yielding", async () => {
		let controller = new AbortController();
		let reason = new Error("navigated away");
		controller.abort(reason);
		let result = await createSlicer("webp", { signal: controller.signal }).yield();
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error).toBeInstanceOf(ImageError);
		expect(result.error.code).toBe("aborted");
		expect(result.error.format).toBe("webp");
		expect(result.error.cause).toBe(reason);
	});

	test("fails with aborted when the signal aborts while it waits", async () => {
		let controller = new AbortController();
		let slicer = createSlicer("webp", { signal: controller.signal });
		let pending = slicer.yield();
		controller.abort();
		let result = await pending;
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("lets queued work run before it resumes", async () => {
		let ran = false;
		void Promise.resolve().then(() => {
			ran = true;
		});
		await createSlicer("png").yield();
		expect(ran).toBe(true);
	});

	test("uses scheduler.yield() where the runtime has it", async () => {
		let schedulerYield = vi.fn(() => Promise.resolve());
		vi.stubGlobal("scheduler", { yield: schedulerYield });
		await createSlicer("png").yield();
		expect(schedulerYield).toHaveBeenCalledTimes(1);
	});

	test("posts through one shared MessageChannel otherwise", async () => {
		let created = 0;
		let posted = 0;
		/** A real channel that counts constructions and messages. */
		class CountingChannel extends MessageChannel {
			constructor() {
				super();
				created += 1;
				let post = this.port2.postMessage.bind(this.port2);
				this.port2.postMessage = (message: unknown) => {
					posted += 1;
					post(message);
				};
			}
		}
		vi.stubGlobal("scheduler", undefined);
		vi.stubGlobal("MessageChannel", CountingChannel);
		vi.resetModules();
		let fresh = await import("./slicer.js");
		let slicer = fresh.createSlicer("png");
		await slicer.yield();
		await fresh.createSlicer("jpeg").yield();
		await Promise.all([slicer.yield(), slicer.yield()]);
		expect(created).toBe(1);
		expect(posted).toBe(4);
	});

	test("falls back to setTimeout without scheduler or MessageChannel", async () => {
		vi.stubGlobal("scheduler", undefined);
		vi.stubGlobal("MessageChannel", undefined);
		let timeout = vi.spyOn(globalThis, "setTimeout");
		let result = await createSlicer("png").yield();
		expect(isSuccess(result)).toBe(true);
		expect(timeout).toHaveBeenCalledWith(expect.any(Function), 0);
	});
});
