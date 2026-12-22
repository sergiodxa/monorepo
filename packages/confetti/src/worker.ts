/**
 * Confetti drawn in a worker, which stays smooth while the page is busy. A burst the worker
 * cannot take, for its custom shape or a browser that refuses to start it, is drawn on the page
 * by code that loads only then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, wrap } from "@sdxc/result";

import type { Piece } from "./physics.js";
import type { Plan } from "./plan.js";
import type { ConfettiOptions } from "./plan.js";
import type { ShapeName } from "./shapes.js";
import type { Order } from "./thread.js";

import { measure, openCanvas, raise } from "./canvas.js";
import { plan, prefersStillness } from "./plan.js";

/** A burst the worker is flying, kept whole so the page can throw it if the worker fails. */
interface Entrusted {
	planned: Plan;
	signal: AbortSignal | undefined;
	clear: () => void;
	resolve: (value: Promise<void> | void) => void;
}

/** The bursts in the worker, by the id it reports them with. */
const ENTRUSTED = new Map<number, Entrusted>();

let thread: Worker | null = null;
let refused = false;
let canvas: HTMLCanvasElement | null = null;
let lastId = 0;

/**
 * Starts the worker before the first burst, which then shows without waiting for a download.
 * Call it when a celebration is likely; calling it again, or on a server, does nothing.
 */
export function preload(): void {
	if (typeof document === "undefined" || prefersStillness()) return;
	if (thread !== null || refused) return;
	if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return;
	let started = wrap(() => new Worker(new URL("./thread.js", import.meta.url), { type: "module" }));
	if (isFailure(started)) {
		refused = true;
		return;
	}
	thread = started.data;
	thread.addEventListener("message", ({ data }: MessageEvent<number>) => finish(data));
	thread.addEventListener("error", takeBack);
}

/**
 * Throws confetti as the package's main `confetti()` does, drawn in a worker. A burst with a
 * custom shape is drawn on the page.
 *
 * @returns A promise that resolves once every piece is gone or `signal` aborts, and rejects with
 * the error a custom shape threw.
 * @throws RangeError when a number is out of its range, `colors` or `shapes` is
 * empty, or a color is not one CSS knows.
 * @example confetti()
 * @example confetti({ from: event.currentTarget, shapes: "heart" })
 */
export function confetti(options: ConfettiOptions = {}): Promise<void> {
	let { signal } = options;
	let planned = plan(options);
	if (planned === null || planned.pieces.length === 0 || signal?.aborted) return Promise.resolve();
	let { pieces, air } = planned;
	if (!pieces.every(isNamed)) return onPage(planned, signal);
	preload();
	if (thread === null) return onPage(planned, signal);

	open();
	let id = ++lastId;
	let { promise, resolve } = Promise.withResolvers<void>();
	let clear = () => {
		order({ clear: id });
		finish(id);
	};
	signal?.addEventListener("abort", clear);
	ENTRUSTED.set(id, { planned, signal, clear, resolve });
	order({ burst: { id, pieces, air } });
	return promise;
}

/** Whether a piece's shape goes by name, which is what can travel to a worker. */
function isNamed(piece: Plan["pieces"][number]): piece is Piece<ShapeName> {
	return typeof piece.shape === "string";
}

/** Loads the code that draws on the page, and throws the burst there. */
async function onPage(planned: Plan, signal?: AbortSignal): Promise<void> {
	let { perform } = await import("./stage.js");
	return perform(planned, signal);
}

/** Sends the worker an order, handing over the canvas in it. */
function order(message: Order): void {
	thread?.postMessage(message, message.canvas ? [message.canvas] : []);
}

/** Raises the open canvas, or opens one and hands it to the worker. */
function open(): void {
	if (canvas?.isConnected) return raise(canvas);
	canvas = openCanvas();
	order({ canvas: canvas.transferControlToOffscreen(), size: measure(canvas) });
	addEventListener("resize", fit);
}

/** Tells the worker the canvas's new size; only the thread that draws can set it. */
function fit(): void {
	if (canvas) order({ size: measure(canvas) });
}

/** Takes the canvas out of the page, and has the worker free its pixels. */
function close(): void {
	removeEventListener("resize", fit);
	canvas?.remove();
	canvas = null;
	order({ canvas: null });
}

/**
 * Settles a burst, closing the canvas behind the last.
 *
 * @param rest - What is left of the burst when it goes on elsewhere.
 */
function finish(id: number, rest?: Promise<void>): void {
	let burst = ENTRUSTED.get(id);
	if (burst === undefined) return;
	ENTRUSTED.delete(id);
	burst.signal?.removeEventListener("abort", burst.clear);
	if (ENTRUSTED.size === 0) close();
	burst.resolve(rest);
}

/** Gives up on a worker that failed, throwing its bursts on the page instead. */
function takeBack(): void {
	refused = true;
	thread?.terminate();
	thread = null;
	for (let [id, { planned, signal }] of ENTRUSTED) finish(id, onPage(planned, signal));
}
