/**
 * Renders inside workerd, which has no threads and whose deployed clock stands still while code
 * runs: a render asked for a thread runs inline to the same pixels, yields by its estimated
 * cost alone, and stops when its signal aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { Pool } from "@sdxc/threads";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Canvas } from "./canvas.js";
import { color, TRANSPARENT } from "./color.js";
import { linearGradient, radialGradient } from "./paint.js";
import { Path } from "./path.js";

afterEach(() => {
	vi.restoreAllMocks();
});

/** A card-sized canvas of gradients and shapes, several milliseconds of work. */
function card(): Canvas {
	let canvas = new Canvas(600, 315);
	canvas.fillRect(
		0,
		0,
		600,
		315,
		linearGradient({
			from: [0, 0],
			to: [600, 315],
			stops: [
				[0, color("#0b0c10")],
				[1, color("#1d2a44")],
			],
		}),
	);
	for (let index = 0; index < 24; index++) {
		canvas.fillRect(
			0,
			0,
			600,
			315,
			radialGradient({
				center: [index * 25, 150],
				radius: 300,
				stops: [
					[0, color("#f0a8")],
					[1, TRANSPARENT],
				],
			}),
		);
	}
	canvas.fillPath(Path.roundedRect(40.5, 40.5, 200, 120, 18), color("#fff"));
	return canvas;
}

describe("rendering on workerd", () => {
	test("has no threads, so a render asked for one runs inline to the same pixels", async () => {
		expect(new Pool().threaded).toBe(false);
		let inline = unwrap(await card().render({ thread: false }));
		let asked = unwrap(await card().render({ thread: true }));
		expect(asked.data).toEqual(inline.data);
	});

	test("yields by estimated cost while the clock stands still", async () => {
		let frozen = performance.now();
		vi.spyOn(performance, "now").mockReturnValue(frozen);
		let ticks = 0;
		let interval = setInterval(() => ticks++, 0);
		let image = unwrap(await card().render());
		clearInterval(interval);
		expect([image.width, image.height]).toEqual([600, 315]);
		expect(ticks).toBeGreaterThan(0);
	});

	test("stops once the signal aborts", async () => {
		let controller = new AbortController();
		let pending = card().render({ signal: controller.signal });
		controller.abort();
		let result = await pending;
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});
