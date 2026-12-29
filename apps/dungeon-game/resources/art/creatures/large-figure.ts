/**
 * A figure for the largest creatures. Its shapes are placed in measures larger than a pixel, and each piece is painted
 * in a window as small as itself, so a picture as wide as half a room is still quick to draw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Box, Point, Shape } from "./figure";

import { Figure, GIANT, marginOf, paint } from "./figure";

/** Shapes painted together, the key of their outline, and the neck they grow from as part of the head. */
interface Piece {
	shapes: ReadonlyArray<Shape>;
	edge: string | null;
	neck: Point | null;
}

/** The space that holds every one of some shapes, in measures. */
function boxOf(shapes: ReadonlyArray<Shape>): Box {
	let boxes = shapes.flatMap(({ box }) => box ?? []);
	return {
		left: Math.min(...boxes.map(({ left }) => left)),
		top: Math.min(...boxes.map(({ top }) => top)),
		right: Math.max(...boxes.map(({ right }) => right)),
		bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
	};
}

/**
 * A figure that takes its shapes in measures and paints them large. Each piece is painted in a window as small as itself,
 * which is what keeps something of this size quick to draw.
 */
export class LargeFigure extends Figure {
	#pieces: Piece[] = [];
	#neck: Point | null = null;
	readonly #scale: number;

	/** Starts empty, with the size of its picture in pixels and how many of them a measure takes. */
	constructor({ height, scale, width }: { width: number; height: number; scale: number }) {
		super(width, height);
		this.#scale = scale;
	}

	/** Draws shapes as one piece with an outline. */
	override draw(...shapes: ReadonlyArray<Shape>): this {
		this.#pieces.push({ shapes, edge: "o", neck: this.#neck });
		return this;
	}

	/** Draws shapes that lie on a surface. */
	override mark(...shapes: ReadonlyArray<Shape>): this {
		this.#pieces.push({ shapes, edge: null, neck: this.#neck });
		return this;
	}

	/** Takes what is drawn inside as the head, which grows from its neck. */
	override head(neck: Point, draw: () => void): this {
		this.#neck = neck;
		draw();
		this.#neck = null;
		return this;
	}

	/** The whole drawing with its margin. */
	override grid(isGiant = false): string[] {
		let margin = marginOf(isGiant);
		let keys = Array.from({ length: this.height + margin * 2 }, () =>
			Array.from({ length: this.width + margin * 2 }, () => "."),
		);
		for (let piece of this.#pieces)
			paintPiece(keys, piece, { margin, scale: this.#scale, isGiant });
		return keys.map((row) => row.join(""));
	}
}

/** Paints a piece over the rows of a picture, through a window that leaves one pixel around it for its outline. */
function paintPiece(
	keys: string[][],
	{ edge, neck, shapes }: Piece,
	{ isGiant, margin, scale }: { margin: number; scale: number; isGiant: boolean },
): void {
	let size = scale * (isGiant && neck !== null ? GIANT : 1);
	let [neckX, neckY] = neck ?? [0, 0];
	let [startX, startY] = [margin + neckX * (scale - size), margin + neckY * (scale - size)];
	let box = boxOf(shapes);
	let left = Math.max(0, Math.floor(startX + box.left * size) - 1);
	let top = Math.max(0, Math.floor(startY + box.top * size) - 1);
	let right = Math.min(keys[0]!.length, Math.ceil(startX + box.right * size) + 1);
	let bottom = Math.min(keys.length, Math.ceil(startY + box.bottom * size) + 1);
	if (right <= left || bottom <= top) return;
	let part = Array.from({ length: bottom - top }, () =>
		Array.from({ length: right - left }, () => ""),
	);
	paint(part, shapes, {
		edge,
		placeOf: (column, row) => [
			(left + column + 0.5 - startX) / size,
			(top + row + 0.5 - startY) / size,
		],
	});
	for (let [row, line] of part.entries())
		for (let [column, key] of line.entries()) if (key !== "") keys[top + row]![left + column] = key;
}
