/**
 * Renders on Node's threads and, in a child process, on Bun's, compared with the same renders
 * inline; and an inline render that yields between commands and stops when its signal aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Observations } from "./render.cases.js";

import { Canvas } from "./canvas.js";
import { color, TRANSPARENT } from "./color.js";
import { radialGradient } from "./paint.js";
import { describeThreadedRender } from "./render-expectations.cases.js";
import { observe } from "./render.cases.js";

/** A font fixture of `@sdxc/font`, by its path under the fixtures folder. */
async function fixture(path: string): Promise<Uint8Array> {
	return new Uint8Array(
		await readFile(new URL(`../../font/src/fixtures/${path}`, import.meta.url)),
	);
}

/** Runs the scenarios under Bun and parses what it saw. */
async function observeInBun(): Promise<Observations> {
	let probe = new URL("./render.bun.probe.ts", import.meta.url).pathname;
	let { stdout } = await promisify(execFile)("bun", [probe], { timeout: 60_000 });
	return JSON.parse(stdout) as Observations;
}

/** Twenty full-canvas gradient fills, each a few milliseconds of work. */
function gradients(): Canvas {
	let canvas = new Canvas(800, 800);
	let glow = radialGradient({
		center: [400, 400],
		radius: 500,
		stops: [
			[0, color("#08f")],
			[1, TRANSPARENT],
		],
	});
	for (let index = 0; index < 20; index++) canvas.fillRect(0, 0, 800, 800, glow);
	return canvas;
}

describeThreadedRender("renders on threads in Node", async () =>
	observe({
		sans: await fixture("inter-regular.ttf"),
		serif: await fixture("PlayfairDisplay/PlayfairDisplay-Regular.otf"),
	}),
);

describeThreadedRender("renders on threads in Bun", observeInBun);

describe("an inline render", () => {
	test("yields to timers between commands", async () => {
		let ticks = 0;
		let interval = setInterval(() => ticks++, 0);
		let result = await gradients().render({ thread: false });
		clearInterval(interval);
		expect(isFailure(result)).toBe(false);
		expect(ticks).toBeGreaterThan(1);
	});

	test("stops at the next command once its signal aborts", async () => {
		let controller = new AbortController();
		let pending = gradients().render({ thread: false, signal: controller.signal });
		setTimeout(() => controller.abort(new Error("gone")), 5);
		let result = await pending;
		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(isFailure(result) && result.error.cause).toEqual(new Error("gone"));
	});

	test("fails at once for a signal already aborted", async () => {
		let result = await gradients().render({ signal: AbortSignal.abort() });
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});
