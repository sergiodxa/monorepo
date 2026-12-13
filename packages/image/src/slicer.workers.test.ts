/**
 * Runs the slicer inside workerd, whose deployed clock stands still while code runs, to show a
 * slice still ends by its pixel count there, that yielding goes through `scheduler.wait(0)` and
 * lets timers run between slices, and that an aborted signal stops the work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import { createSlicer } from "./slicer.js";

afterEach(() => {
	vi.restoreAllMocks();
});

describe("createSlicer on workerd", () => {
	test("due turns true by pixel count when the clock stands still", () => {
		/** Deployed workerd holds the clock while code runs; the local test runtime lets it move. */
		let frozen = performance.now();
		vi.spyOn(performance, "now").mockReturnValue(frozen);
		let slicer = createSlicer("jpeg", { budget: 8, pixelsPerMs: 1000 });
		let units = 0;
		while (!slicer.due(100) && units < 1000) units += 1;
		expect(units).toBe(79);
	});

	test("yield returns to the event loop and starts a new slice", async () => {
		let slicer = createSlicer("png", { budget: 60_000, pixelsPerMs: 1 / 6000 });
		expect(slicer.due(10)).toBe(true);
		let ran = false;
		void Promise.resolve().then(() => {
			ran = true;
		});
		expect(isSuccess(await slicer.yield())).toBe(true);
		expect(ran).toBe(true);
		expect(slicer.due(9)).toBe(false);
	});

	test("a timer scheduled before a sliced loop fires between its slices", async () => {
		let fired = false;
		setTimeout(() => {
			fired = true;
		}, 0);
		let slicer = createSlicer("png", { budget: 1, pixelsPerMs: 10_000 });
		let slices = 0;
		let units = 0;
		while (!fired && slices < 200) {
			while (!slicer.due(1)) units += 1;
			slices += 1;
			expect(isSuccess(await slicer.yield())).toBe(true);
		}
		expect(units).toBeGreaterThan(0);
		expect(fired).toBe(true);
		expect(slices).toBeLessThan(200);
	});

	test("yields through workerd's own scheduler.wait(0), which lets other requests in", async () => {
		let { scheduler } = globalThis as unknown as { scheduler: { wait(ms: number): Promise<void> } };
		let wait = vi.spyOn(scheduler, "wait");
		vi.resetModules();
		let fresh = await import("./slicer.js");
		expect(isSuccess(await fresh.createSlicer("png").yield())).toBe(true);
		expect(wait).toHaveBeenCalledWith(0);
	});

	test("an aborted signal ends the work with aborted", async () => {
		let controller = new AbortController();
		let slicer = createSlicer("webp", { signal: controller.signal, budget: Infinity });
		expect(slicer.due(1)).toBe(false);
		controller.abort(new Error("cancelled"));
		expect(slicer.due(1)).toBe(true);
		let result = await slicer.yield();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});
