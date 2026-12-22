/**
 * Draws confetti on a canvas, whichever thread owns it: the page's own, or a worker's. It reads
 * pieces and leaves them as they are, so moving and drawing stay apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Paint, Piece } from "./physics.js";

import { opacity } from "./physics.js";

/**
 * Paints the pieces showing `side`, each narrowed as it turns and placed with one matrix. A
 * launch keeps pieces of one color together, so the canvas reads each color once a frame, the
 * slowest part of drawing thousands.
 */
export function paint(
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
