/**
 * The worker that flies confetti away from the page's thread, so a busy page leaves it smooth.
 * It draws on the canvas the page hands over, and names each burst back to the page as it ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Size } from "./canvas.js";
import type { Surface } from "./loop.js";
import type { Air, Piece } from "./physics.js";
import type { ShapeName } from "./shapes.js";

import { fly, show } from "./loop.js";
import { drawing } from "./shapes.js";

/** What the page asks of the worker, one thing or several at once. */
export interface Order {
	/** The canvas to draw on from now on, or `null` to let the last one go. */
	canvas?: OffscreenCanvas | null;
	/** The pixels the canvas covers. */
	size?: Size;
	/** A burst to fly, under the id its end is reported with. */
	burst?: { id: number; pieces: Array<Piece<ShapeName>>; air: Air };
	/** The id of a burst to end at once. */
	clear?: number;
}

/** What ends each burst in flight, by its id. */
const ENDINGS = new Map<number, () => void>();

let surface: Surface | null = null;

addEventListener("message", ({ data: order }: MessageEvent<Order>) => {
	if (order.canvas !== undefined) show((surface = order.canvas && surfaceOf(order.canvas)));
	if (order.size && surface) {
		let { width, height, density } = order.size;
		Object.assign(surface.context.canvas, { width, height });
		surface.density = density;
	}
	if (order.clear !== undefined) {
		let end = ENDINGS.get(order.clear);
		if (typeof end === "function") end();
	}
	if (order.burst) start(order.burst);
});

/**
 * A surface over the page's canvas, which draws with the same calls as one on the page. A worker
 * that gets no context throws, and the page takes its bursts back when it hears that.
 */
function surfaceOf(canvas: OffscreenCanvas): Surface {
	let context = canvas.getContext("2d");
	if (context === null) throw new Error("This worker cannot draw on a canvas.");
	return { context: context as unknown as CanvasRenderingContext2D, density: 1 };
}

/** Flies one burst, and tells the page when it is over. */
function start({ id, pieces, air }: NonNullable<Order["burst"]>): void {
	let drawn = pieces.map((piece) => ({ ...piece, shape: drawing(piece.shape) }));
	let clear = fly(drawn, air, () => {
		ENDINGS.delete(id);
		postMessage(id);
	});
	ENDINGS.set(id, clear);
}
