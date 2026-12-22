/**
 * The canvas every burst on the page's own thread shares. It opens with the first burst and
 * leaves the document with the last piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Surface } from "./loop.js";
import type { Plan } from "./plan.js";

import { measure, openCanvas, raise } from "./canvas.js";
import { fly, isIdle, show } from "./loop.js";
import { drawing } from "./shapes.js";

let stage: Surface | null = null;

/**
 * Flies a planned burst over the page.
 *
 * @param signal - Clears the pieces at once when it aborts.
 * @returns A promise that resolves once the pieces are gone, and rejects if a shape throws.
 */
export function perform({ pieces, air }: Plan, signal?: AbortSignal): Promise<void> {
	if (pieces.length === 0 || signal?.aborted || !open()) return Promise.resolve();
	let { promise, resolve, reject } = Promise.withResolvers<void>();
	let drawn = pieces.map((piece) => ({ ...piece, shape: drawing(piece.shape) }));
	let clear = fly(drawn, air, (error) => {
		signal?.removeEventListener("abort", clear);
		if (isIdle()) close();
		if (error) reject(error);
		else resolve();
	});
	signal?.addEventListener("abort", clear);
	return promise;
}

/**
 * Raises the open canvas, or opens one.
 *
 * @returns Whether the browser gave the canvas a context to draw with.
 */
function open(): boolean {
	if (stage?.context.canvas.isConnected) {
		raise(stage.context.canvas);
		return true;
	}
	let canvas = openCanvas();
	let context = canvas.getContext("2d");
	if (context === null) {
		canvas.remove();
		return false;
	}
	stage = { context, density: 1 };
	show(stage);
	fit();
	addEventListener("resize", fit);
	return true;
}

/** Takes the canvas out of the page, ready for a later burst to open a new one. */
function close(): void {
	removeEventListener("resize", fit);
	stage?.context.canvas.remove();
	stage = null;
	show(null);
}

/** Sizes the open canvas to the viewport: once as it opens, and again on every resize. */
function fit(): void {
	if (stage === null) return;
	let { canvas } = stage.context;
	let { width, height, density } = measure(canvas);
	Object.assign(canvas, { width, height });
	stage.density = density;
}
