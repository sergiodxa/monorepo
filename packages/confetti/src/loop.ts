/**
 * Keeps bursts moving on whichever canvas it is shown, one frame loop for all of them. The page
 * and the worker each load their own copy, so both fly, limit and end pieces the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, wrap } from "@sdxc/result";

import type { Air, Piece } from "./physics.js";

import { paint } from "./paint.js";
import { isAlive, step } from "./physics.js";

/** Pieces in flight at once, across every burst; past it the oldest leave first. */
const MAX_ALIVE = 1500;

/** The longest step a frame moves, in seconds, so a page that stalled resumes where it was. */
const MAX_STEP = 0.05;

/** What bursts draw on. */
export interface Surface {
	context: CanvasRenderingContext2D;
	/** Canvas pixels per CSS pixel. */
	density: number;
}

/** One burst in flight. */
interface Burst {
	pieces: Piece[];
	air: Air;
	/** Hears the burst end, with the error a shape threw if one did. */
	done: (error?: Error) => void;
}

let surface: Surface | null = null;
let bursts: Burst[] = [];
let frame = 0;
let lastFrameAt = 0;

/** Draws the bursts on `next` from the coming frame on, or lets the last canvas go. */
export function show(next: Surface | null): void {
	surface = next;
}

/** Whether every burst has ended. */
export function isIdle(): boolean {
	return bursts.length === 0;
}

/**
 * Flies `pieces` through `air` until the last is gone.
 *
 * @param done - Called once, after the burst has left.
 * @returns A function that ends the burst at once.
 */
export function fly(pieces: Piece[], air: Air, done: Burst["done"]): () => void {
	let burst: Burst = { pieces, air, done };
	bursts.push(burst);
	makeRoom();
	if (frame === 0) {
		lastFrameAt = performance.now();
		frame = requestAnimationFrame(draw);
	}
	return () => end(burst);
}

/** Ends one burst, the first time it is asked to. */
function end(burst: Burst, error?: Error): void {
	if (!bursts.includes(burst)) return;
	bursts = bursts.filter((other) => other !== burst);
	burst.done(error);
}

/** Drops the oldest pieces until the rest fit in {@link MAX_ALIVE}. */
function makeRoom(): void {
	let extra = bursts.reduce((total, burst) => total + burst.pieces.length, 0) - MAX_ALIVE;
	for (let burst of bursts) {
		if (extra <= 0) return;
		extra -= burst.pieces.splice(0, extra).length;
		if (burst.pieces.length === 0) end(burst);
	}
}

/** Moves and paints every burst, then asks for the next frame while any is left. */
function draw(now: number): void {
	frame = 0;
	if (surface === null) return;
	let { context, density } = surface;
	let { width, height } = context.canvas;
	let seconds = Math.min(MAX_STEP, Math.max(0, (now - lastFrameAt) / 1000));
	lastFrameAt = now;
	context.setTransform(1, 0, 0, 1, 0, 0);
	context.clearRect(0, 0, width, height);

	for (let burst of bursts) {
		step(burst.pieces, seconds, burst.air);
		burst.pieces = burst.pieces.filter((piece) => isAlive(piece, height / density));
		let painted = wrap(() => {
			for (let side of ["back", "front"] as const) paint(context, burst.pieces, side, density);
		});
		if (isFailure(painted)) end(burst, painted.error);
		else if (burst.pieces.length === 0) end(burst);
	}
	if (bursts.length > 0 && frame === 0) frame = requestAnimationFrame(draw);
}
