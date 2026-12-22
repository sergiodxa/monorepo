/**
 * The canvas every burst shares. It opens in the browser's top layer with the first burst, so
 * confetti shows above an open dialog, lets every click through to the page, and leaves the
 * document with the last piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, wrap } from "@sdxc/result";

import type { Air, Paint, Piece } from "./physics.js";

import { isAlive, opacity, step } from "./physics.js";

/** Pieces in flight at once, across every burst; past it the oldest leave first. */
const MAX_ALIVE = 1500;

/** The most canvas pixels per CSS pixel: a sharper screen costs memory nobody sees in motion. */
const MAX_DENSITY = 2;

/** The longest step a frame moves, in seconds, so a page that stalled resumes where it was. */
const MAX_STEP = 0.05;

/** One burst on the stage. */
interface Burst {
	pieces: Piece[];
	air: Air;
	/** Ends the burst, with the error a shape threw if one did. */
	settle: (error?: Error) => void;
}

/** The open canvas. */
interface Stage {
	canvas: HTMLCanvasElement;
	context: CanvasRenderingContext2D;
	/** Canvas pixels per CSS pixel. */
	density: number;
}

let stage: Stage | null = null;
let bursts: Burst[] = [];
let frame = 0;
let lastFrameAt = 0;

/**
 * Flies `pieces` over the page, through `air`.
 *
 * @param signal - Clears the pieces at once when it aborts.
 * @returns A promise that resolves once the pieces are gone, and rejects if a shape throws.
 */
export function perform(pieces: Piece[], air: Air, signal?: AbortSignal): Promise<void> {
	if (pieces.length === 0 || signal?.aborted || !raise()) return Promise.resolve();
	let { promise, resolve, reject } = Promise.withResolvers<void>();
	let clear = () => end(burst);
	let burst: Burst = {
		pieces,
		air,
		settle(error) {
			signal?.removeEventListener("abort", clear);
			if (error) reject(error);
			else resolve();
		},
	};
	signal?.addEventListener("abort", clear);
	bursts.push(burst);
	makeRoom();
	if (frame === 0) {
		lastFrameAt = performance.now();
		frame = requestAnimationFrame(draw);
	}
	return promise;
}

/**
 * Puts the canvas above everything in the top layer, opening it when it is closed. Raising it
 * again for each burst covers a dialog that opened since the last one.
 *
 * @returns Whether the browser gave the canvas a context to draw with.
 */
function raise(): boolean {
	if (stage?.canvas.isConnected) {
		stage.canvas.hidePopover();
		stage.canvas.showPopover();
		return true;
	}
	let canvas = document.createElement("canvas");
	let context = canvas.getContext("2d");
	if (context === null) return false;
	canvas.popover = "manual";
	canvas.setAttribute("aria-hidden", "true");
	canvas.dataset.confetti = "";
	Object.assign(canvas.style, {
		all: "initial",
		position: "fixed",
		inset: "0",
		display: "block",
		width: "100%",
		height: "100%",
		pointerEvents: "none",
	});
	document.documentElement.append(canvas);
	canvas.showPopover();
	stage = { canvas, context, density: 1 };
	fit();
	addEventListener("resize", fit);
	return true;
}

/** Takes the canvas out of the page, ready for a later burst to open a new one. */
function close(): void {
	cancelAnimationFrame(frame);
	frame = 0;
	removeEventListener("resize", fit);
	stage?.canvas.remove();
	stage = null;
}

/** Ends one burst, closing the stage behind the last. */
function end(burst: Burst, error?: Error): void {
	if (!bursts.includes(burst)) return;
	bursts = bursts.filter((other) => other !== burst);
	if (bursts.length === 0) close();
	burst.settle(error);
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
	if (!stage?.canvas.isConnected) {
		for (let burst of bursts) end(burst);
		return;
	}
	let { canvas, context, density } = stage;
	let seconds = Math.min(MAX_STEP, Math.max(0, (now - lastFrameAt) / 1000));
	lastFrameAt = now;
	let height = canvas.height / density;
	context.setTransform(1, 0, 0, 1, 0, 0);
	context.clearRect(0, 0, canvas.width, canvas.height);

	for (let burst of bursts) {
		step(burst.pieces, seconds, burst.air);
		burst.pieces = burst.pieces.filter((piece) => isAlive(piece, height));
		let painted = wrap(() => {
			for (let side of ["back", "front"] as const) paint(context, burst.pieces, side, density);
		});
		if (isFailure(painted)) end(burst, painted.error);
		else if (burst.pieces.length === 0) end(burst);
	}
	if (bursts.length > 0 && frame === 0) frame = requestAnimationFrame(draw);
}

/** Sizes the open canvas to the viewport: once as it opens, and again on every resize. */
function fit(): void {
	if (stage === null) return;
	let { canvas } = stage;
	stage.density = Math.min(devicePixelRatio, MAX_DENSITY);
	canvas.width = Math.round(canvas.clientWidth * stage.density);
	canvas.height = Math.round(canvas.clientHeight * stage.density);
}

/**
 * Paints the pieces showing `side`, each narrowed as it turns and placed with one matrix. A
 * launch keeps pieces of one color together, so the canvas reads each color once a frame, the
 * slowest part of drawing thousands.
 */
function paint(
	context: CanvasRenderingContext2D,
	pieces: readonly Piece[],
	side: keyof Paint,
	density: number,
): void {
	let color = "";
	let alpha = -1;
	for (let piece of pieces) {
		let { facing, x, y } = piece;
		if (facing < 0 !== (side === "back")) continue;
		if (color !== piece.paint[side]) {
			color = piece.paint[side];
			context.fillStyle = color;
		}
		let cos = Math.cos(piece.rotation) * density;
		let sin = Math.sin(piece.rotation) * density;
		context.setTransform(cos * facing, sin * facing, -sin, cos, x * density, y * density);
		let solid = opacity(piece);
		if (alpha !== solid) {
			alpha = solid;
			context.globalAlpha = solid;
		}
		piece.shape(context, piece.size);
	}
}
