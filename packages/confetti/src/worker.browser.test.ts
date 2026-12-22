/**
 * Tests confetti drawn in a real worker: pieces show and keep moving while the page is blocked,
 * bursts end, clear and make room as they do on the page, and a burst the worker cannot take is
 * drawn on the page instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createRandom } from "@sdxc/random";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cdp, page } from "vitest/browser";

import { MAX_COUNT } from "./plan.js";
import { defineShape } from "./shapes.js";

const RealWorker = window.Worker;

let controller: AbortController;
let started: string[];
let copies = 0;
let worker: typeof import("./worker.js");

/**
 * Loads a copy of the module for each test, since it keeps its worker, or remembers that one
 * failed, for as long as the page lives. The browser tells copies apart by their address.
 */
beforeEach(async () => {
	controller = new AbortController();
	started = [];
	vi.stubGlobal(
		"Worker",
		class extends RealWorker {
			constructor(url: string | URL, options?: WorkerOptions) {
				super(url, options);
				started.push(String(url));
			}
		},
	);
	let fresh = import.meta.url.replace(/[^/]*$/, `worker.ts?copy=${++copies}`);
	worker = await import(/* @vite-ignore */ fresh);
});

afterEach(async () => {
	controller.abort();
	vi.unstubAllGlobals();
	await media("no-preference");
});

/** Sets the page's motion preference as the visitor's system would. */
async function media(value: "no-preference" | "reduce"): Promise<void> {
	let session = cdp() as unknown as {
		send: (method: string, params: object) => Promise<unknown>;
	};
	await session.send("Emulation.setEmulatedMedia", {
		features: [{ name: "prefers-reduced-motion", value }],
	});
}

/** Every open confetti canvas. */
function canvases(): HTMLCanvasElement[] {
	return [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-confetti]")];
}

/** The pixels of the frame the open canvas shows, copied since its own context is elsewhere. */
function shown(): Uint8ClampedArray {
	let source = canvases()[0]!;
	let copy = new OffscreenCanvas(source.width, source.height).getContext("2d")!;
	copy.drawImage(source, 0, 0);
	return copy.getImageData(0, 0, source.width, source.height).data;
}

/** The opaque pixels among `pixels`, as red, green and blue. */
function solid(pixels: Uint8ClampedArray): number[][] {
	let found: number[][] = [];
	for (let index = 0; index < pixels.length; index += 4) {
		if (pixels[index + 3] === 255) found.push(Array.from(pixels.slice(index, index + 3)));
	}
	return found;
}

/** Whether the open canvas still belongs to the page, which a canvas in a worker does not. */
function isDrawnOnPage(): boolean {
	try {
		return canvases()[0]!.getContext("2d") !== null;
	} catch {
		return false;
	}
}

describe("confetti in a worker", () => {
	test("draws the caller's color from another thread, above everything", async () => {
		let options = { from: { x: 200, y: 200 }, colors: "#00f", signal: controller.signal };
		void worker.confetti({ ...options, random: createRandom("blue") });
		await vi.waitFor(() => expect(solid(shown()).length).toBeGreaterThan(50));
		expect(solid(shown()).every(([red, , blue]) => blue! > 100 && red! < 60)).toBe(true);
		expect(canvases()[0]!.matches(":popover-open")).toBe(true);
		expect(isDrawnOnPage()).toBe(false);
	});

	test("resolves and removes the canvas once every piece is gone, then flies again", async () => {
		let short = { from: { x: 50, y: 50 }, count: 5, life: 0.1 };
		await worker.confetti(short);
		expect(canvases()).toHaveLength(0);
		await worker.confetti(short);
		expect(canvases()).toHaveLength(0);
		expect(started).toHaveLength(1);
	});

	test("clears one burst when its signal aborts and leaves the other flying", async () => {
		let first = new AbortController();
		let cleared = worker.confetti({ signal: first.signal });
		void worker.confetti({ signal: controller.signal });
		first.abort();
		await cleared;
		expect(canvases()).toHaveLength(1);
		controller.abort();
		expect(canvases()).toHaveLength(0);
	});

	test("drops the oldest burst when quick taps pass the limit on pieces in flight", async () => {
		let burst = { count: MAX_COUNT, life: 10, signal: controller.signal };
		let settled = vi.fn();
		let oldest = worker.confetti(burst);
		void worker.confetti(burst).then(settled);
		void worker.confetti(burst);
		await oldest;
		expect(settled).not.toHaveBeenCalled();
		expect(canvases()).toHaveLength(1);
	});

	test("follows the viewport as it resizes", async () => {
		let { innerWidth: width, innerHeight: height } = window;
		void worker.confetti({ from: { x: 200, y: 200 }, life: 5, signal: controller.signal });
		await page.viewport(500, 300);
		let expected = 500 * Math.min(devicePixelRatio, 2);
		await vi.waitFor(() => expect(canvases()[0]!.width).toBe(expected));
		await page.viewport(width, height);
	});

	test("starts one worker ahead of the first burst", () => {
		worker.preload();
		worker.preload();
		void worker.confetti({ signal: controller.signal });
		expect(started).toHaveLength(1);
	});

	test("starts no worker for a visitor who prefers reduced motion", async () => {
		await media("reduce");
		worker.preload();
		await worker.confetti();
		expect(started).toHaveLength(0);
		expect(canvases()).toHaveLength(0);
		expect(() => worker.confetti({ count: -1 })).toThrow(RangeError);
	});
});

describe("drawing on the page instead", () => {
	test("draws a custom shape, and rejects with the error it throws", async () => {
		let drew = vi.fn();
		void worker.confetti({ shapes: defineShape(drew), signal: controller.signal });
		await vi.waitFor(() => expect(drew).toHaveBeenCalled());
		expect(started).toHaveLength(0);
		let broken = defineShape(() => {
			throw new Error("no such shape");
		});
		await expect(worker.confetti({ shapes: broken })).rejects.toThrow("no such shape");
	});

	test("takes over the burst of a worker that fails to load", async () => {
		class Missing extends RealWorker {
			constructor() {
				super("/no-such-worker.js", { type: "module" });
				queueMicrotask(() => this.dispatchEvent(new Event("error")));
			}
		}
		vi.stubGlobal("Worker", Missing);
		let flown = worker.confetti({ from: { x: 50, y: 50 }, count: 40, life: 0.3 });
		await vi.waitFor(() => expect(isDrawnOnPage()).toBe(true));
		await flown;
		expect(canvases()).toHaveLength(0);
	});

	test("draws when the browser refuses the worker outright", async () => {
		let refuse = vi.fn(() => {
			throw new DOMException("Refused", "SecurityError");
		});
		vi.stubGlobal("Worker", refuse);
		void worker.confetti({ signal: controller.signal });
		void worker.confetti({ signal: controller.signal });
		await vi.waitFor(() => expect(canvases()).toHaveLength(1));
		expect(isDrawnOnPage()).toBe(true);
		expect(refuse).toHaveBeenCalledTimes(1);
	});

	test("skips a burst that aborted before the page's code arrived", async () => {
		let settled = worker.confetti({ shapes: defineShape(() => {}), signal: controller.signal });
		controller.abort();
		await settled;
		expect(canvases()).toHaveLength(0);
	});
});
