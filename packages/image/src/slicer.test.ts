/**
 * Tests for `createSlicer`: a slice ends by the clock or by the pixel count, `Infinity` never
 * yields, an aborted signal fails with `"aborted"`, yielding picks the runtime's best yield once
 * at load, and on Node a sliced loop lets timers and HTTP requests in between its slices.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createServer } from "node:http";

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ImageError } from "./image.js";
import { createSlicer } from "./slicer.js";

/** The most slices {@link slicedLoop} runs: half a second of work at 1 ms a slice. */
const MAX_SLICES = 500;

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
		vi.stubGlobal("scheduler", { yield: schedulerYield, wait: vi.fn() });
		let fresh = await freshSlicer();
		await fresh.createSlicer("png").yield();
		expect(schedulerYield).toHaveBeenCalledTimes(1);
	});

	test("waits zero ms on workerd's scheduler.wait()", async () => {
		let wait = vi.fn((_ms: number) => Promise.resolve());
		vi.stubGlobal("scheduler", { wait });
		let fresh = await freshSlicer();
		await fresh.createSlicer("png").yield();
		expect(wait).toHaveBeenCalledWith(0);
	});

	test("uses setTimeout(0) on workerd without scheduler.wait()", async () => {
		vi.stubGlobal("scheduler", undefined);
		vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
		let immediate = vi.spyOn(globalThis, "setImmediate");
		let timeout = vi.spyOn(globalThis, "setTimeout");
		let fresh = await freshSlicer();
		await fresh.createSlicer("png").yield();
		expect(timeout).toHaveBeenCalledWith(expect.any(Function), 0);
		expect(immediate).not.toHaveBeenCalled();
	});

	test("uses setImmediate on Node and Bun", async () => {
		vi.stubGlobal("scheduler", undefined);
		let immediate = vi.spyOn(globalThis, "setImmediate");
		let fresh = await freshSlicer();
		await fresh.createSlicer("png").yield();
		expect(immediate).toHaveBeenCalledTimes(1);
	});

	test("posts through one shared MessageChannel without setImmediate", async () => {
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
		vi.stubGlobal("setImmediate", undefined);
		vi.stubGlobal("MessageChannel", CountingChannel);
		let fresh = await freshSlicer();
		let slicer = fresh.createSlicer("png");
		await slicer.yield();
		await fresh.createSlicer("jpeg").yield();
		await Promise.all([slicer.yield(), slicer.yield()]);
		expect(created).toBe(1);
		expect(posted).toBe(4);
	});

	test("falls back to setTimeout without scheduler, setImmediate or MessageChannel", async () => {
		vi.stubGlobal("scheduler", undefined);
		vi.stubGlobal("setImmediate", undefined);
		vi.stubGlobal("MessageChannel", undefined);
		let timeout = vi.spyOn(globalThis, "setTimeout");
		let fresh = await freshSlicer();
		let result = await fresh.createSlicer("png").yield();
		expect(isSuccess(result)).toBe(true);
		expect(timeout).toHaveBeenCalledWith(expect.any(Function), 0);
	});
});

describe("between slices on Node", () => {
	test("a timer scheduled before a sliced loop fires before the loop ends", async () => {
		let fired = false;
		setTimeout(() => {
			fired = true;
		}, 0);
		let slices = await slicedLoop(() => fired);
		expect(fired).toBe(true);
		expect(slices).toBeLessThan(MAX_SLICES);
	});

	test("an HTTP request is answered while a sliced loop runs", async () => {
		let server = createServer((_request, response) => response.end("pong"));
		await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
		let address = server.address();
		let port = typeof address === "object" && address ? address.port : 0;
		let body: string | undefined;
		void fetch(`http://127.0.0.1:${port}/`)
			.then((response) => response.text())
			.then((text) => {
				body = text;
			});
		let slices = await slicedLoop(() => body !== undefined);
		await new Promise<void>((resolve) => server.close(() => resolve()));
		expect(body).toBe("pong");
		expect(slices).toBeLessThan(MAX_SLICES);
	});
});

/**
 * A fake codec: busy slices of 1 ms each, yielding between them, until `done` holds or
 * {@link MAX_SLICES} pass. Resolves with the slices it ran.
 */
async function slicedLoop(done: () => boolean): Promise<number> {
	let slicer = createSlicer("png", { budget: 1, pixelsPerMs: Infinity });
	let slices = 0;
	let units = 0;
	while (!done() && slices < MAX_SLICES) {
		while (!slicer.due(1)) units += 1;
		slices += 1;
		await slicer.yield();
	}
	expect(units).toBeGreaterThan(0);
	return slices;
}

/** The slicer module loaded anew, so it picks its yield from the globals stubbed now. */
async function freshSlicer(): Promise<typeof import("./slicer.js")> {
	vi.resetModules();
	return import("./slicer.js");
}
