/**
 * A canvas's recording as plain data, and the replay that draws it. The calling thread and a
 * worker run the same replay over the same numbers, so a render's pixels are identical wherever
 * it runs; the data structured-clones in a few buffers, with no objects per command.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Font } from "@sdxc/font";
import type { Image } from "@sdxc/image";

import type { Raster } from "./types.js";

import { compilePaint } from "./paint.js";
import { Path } from "./path.js";
import { Surface } from "./surface.js";

/**
 * The command codes. Every command is its code, its estimated cost in nanoseconds, then its
 * operands, all in one `Float64Array`, so coordinates keep every bit the caller passed.
 */
export const OP = { RECT: 1, PATH: 2, LAYER: 3, MASK: 4, POP: 5, TEXT: 6 } as const;

/** How a paint is tagged inside a command, ahead of its numbers. */
const PAINT = { SOLID: 0, LINEAR: 1, RADIAL: 2, IMAGE: 3 } as const;

/** How an outline command is tagged inside a glyph's numbers, ahead of its points. */
const OUTLINE = { MOVE: 0, LINE: 1, QUAD: 2, CUBIC: 3, CLOSE: 4 } as const;

/** The transform an image pattern without one is drawn with. */
const IDENTITY: Raster.Matrix = [1, 0, 0, 1, 0, 0];

/** Everything a render needs, with no reference back to the canvas or its fonts. */
export interface RenderJob {
	width: number;
	height: number;
	commands: Float64Array;
	/** The images image patterns draw, by the index their paint records. */
	images: Image[];
	/** Every glyph outline text draws, in font units, y up, packed one after another. */
	outlines: Float64Array;
	/** Three numbers per glyph slot: where its outline starts and ends, and its font's units per em. */
	glyphs: Float64Array;
}

/**
 * Writes a paint's numbers onto `out`, with an image registered through `imageIndex` so the
 * job carries each image once however many fills draw it.
 */
export function encodePaint(
	paint: Raster.Paint,
	out: number[],
	imageIndex: (image: Image) => number,
): void {
	if (!("kind" in paint)) {
		out.push(PAINT.SOLID, paint.r, paint.g, paint.b, paint.a);
		return;
	}
	if (paint.kind === "image") {
		out.push(PAINT.IMAGE, imageIndex(paint.image), ...(paint.transform ?? IDENTITY));
		out.push(paint.sampling === "nearest" ? 1 : 0);
		return;
	}
	if (paint.kind === "linear") {
		out.push(PAINT.LINEAR, ...paint.from, ...paint.to);
	} else {
		let [rx, ry] = typeof paint.radius === "number" ? [paint.radius, paint.radius] : paint.radius;
		out.push(PAINT.RADIAL, ...paint.center, rx, ry);
	}
	out.push(paint.stops.length);
	for (let [offset, color] of paint.stops) out.push(offset, color.r, color.g, color.b, color.a);
}

/**
 * A glyph's outline in font units as packed numbers: a tag per command, then its points.
 * `Path` replays them scaled exactly as `Font.path` scales them.
 */
export function packOutline(commands: Font.Command[]): Float64Array {
	let numbers: number[] = [];
	for (let command of commands) {
		if (command.type === "move") numbers.push(OUTLINE.MOVE, command.x, command.y);
		else if (command.type === "line") numbers.push(OUTLINE.LINE, command.x, command.y);
		else if (command.type === "quad") {
			numbers.push(OUTLINE.QUAD, command.cx, command.cy, command.x, command.y);
		} else if (command.type === "cubic") {
			numbers.push(
				OUTLINE.CUBIC,
				command.c1x,
				command.c1y,
				command.c2x,
				command.c2y,
				command.x,
				command.y,
			);
		} else numbers.push(OUTLINE.CLOSE);
	}
	return Float64Array.from(numbers);
}

/**
 * Replays `job` onto a fresh surface one command at a time, yielding each command's estimated
 * cost in nanoseconds so a caller can yield to its event loop between them. Layers the
 * recording left open are never composited.
 *
 * @yields The cost of the command just drawn
 * @returns The surface, ready to read
 */
export function* replay(job: RenderJob): Generator<number, Surface, void> {
	let surface = new Surface(job.width, job.height);
	let reader = new CommandReader(job);
	let commands = job.commands;
	while (reader.at < commands.length) {
		let op = reader.next();
		let cost = reader.next();
		if (op === OP.RECT) {
			let x = reader.next();
			let y = reader.next();
			let width = reader.next();
			let height = reader.next();
			surface.fillRect(x, y, width, height, compilePaint(reader.paint()));
		} else if (op === OP.PATH) {
			let rule: "nonzero" | "evenodd" = reader.next() === 1 ? "evenodd" : "nonzero";
			let paint = reader.paint();
			let count = reader.next();
			let segments = commands.subarray(reader.at, reader.at + count);
			reader.at += count;
			surface.fillPath(segments, compilePaint(paint), rule);
		} else if (op === OP.LAYER) surface.push(null, reader.next());
		else if (op === OP.MASK) surface.push(compilePaint(reader.paint()), 1);
		else if (op === OP.POP) surface.pop();
		else if (op === OP.TEXT) {
			let shader = compilePaint(reader.paint());
			surface.fillPath(reader.line().segments, shader, "nonzero");
		}
		yield cost;
	}
	return surface;
}

/**
 * The surface's drawn pixels as an `Image` whose bytes sit in an ordinary `ArrayBuffer` of
 * their own, so they transfer, hash and encode anywhere.
 */
export function readAll(surface: Surface): Image {
	let data = new Uint8ClampedArray(surface.width * surface.height * 4);
	let [top, bottom] = surface.drawnRows;
	surface.read(data, top, bottom);
	return { width: surface.width, height: surface.height, data };
}

/** A cursor over a job's commands that decodes paints and text lines in place. */
class CommandReader {
	/** The index of the next number to read; a path command moves it past its edges. */
	at = 0;
	#job: RenderJob;

	constructor(job: RenderJob) {
		this.#job = job;
	}

	/** The next number, advancing past it. */
	next(): number {
		return this.#job.commands[this.at++] as number;
	}

	/** The paint encoded at the cursor, as the object `compilePaint` takes. */
	paint(): Raster.Paint {
		let kind = this.next();
		if (kind === PAINT.SOLID) {
			return { r: this.next(), g: this.next(), b: this.next(), a: this.next() };
		}
		if (kind === PAINT.IMAGE) {
			let image = this.#job.images[this.next()] as Image;
			let transform = this.#numbers(6) as Raster.Matrix;
			let sampling = this.next() === 1 ? ("nearest" as const) : ("smooth" as const);
			return { kind: "image", image, transform, sampling };
		}
		if (kind === PAINT.LINEAR) {
			let [x0, y0, x1, y1] = this.#numbers(4) as [number, number, number, number];
			return { kind: "linear", from: [x0, y0], to: [x1, y1], stops: this.#stops() };
		}
		let [cx, cy, rx, ry] = this.#numbers(4) as [number, number, number, number];
		return { kind: "radial", center: [cx, cy], radius: [rx, ry], stops: this.#stops() };
	}

	/**
	 * A text line at the cursor as one path: each glyph's outline scaled to the line's size and
	 * placed at its origin, so overlapping glyphs fill once.
	 */
	line(): Path {
		let size = this.next();
		let count = this.next();
		let path = new Path();
		for (let index = 0; index < count; index++) {
			let slot = this.next();
			let x = this.next();
			let y = this.next();
			this.#glyph(slot, size, x, y, path);
			path.close();
		}
		return path;
	}

	/** `count` numbers from the cursor. */
	#numbers(count: number): number[] {
		let numbers: number[] = [];
		for (let index = 0; index < count; index++) numbers.push(this.next());
		return numbers;
	}

	/** A gradient's stops: their count, then an offset and a colour each. */
	#stops(): Raster.Stop[] {
		let count = this.next();
		let stops: Raster.Stop[] = [];
		for (let index = 0; index < count; index++) {
			let offset = this.next();
			stops.push([offset, { r: this.next(), g: this.next(), b: this.next(), a: this.next() }]);
		}
		return stops;
	}

	/**
	 * Appends glyph `slot` to `path` in pixel space: scaled by `size / unitsPerEm`, y flipped,
	 * its origin at `(x, y)`, with the same arithmetic `Font.path` uses.
	 */
	#glyph(slot: number, size: number, x: number, y: number, path: Path): void {
		let { glyphs, outlines } = this.#job;
		let start = glyphs[slot * 3] as number;
		let end = glyphs[slot * 3 + 1] as number;
		let scale = size / (glyphs[slot * 3 + 2] as number);
		let px = (value: number) => x + value * scale;
		let py = (value: number) => y - value * scale;
		for (let at = start; at < end;) {
			let tag = outlines[at] as number;
			let a = outlines[at + 1] as number;
			let b = outlines[at + 2] as number;
			if (tag === OUTLINE.MOVE) {
				path.moveTo(px(a), py(b));
				at += 3;
			} else if (tag === OUTLINE.LINE) {
				path.lineTo(px(a), py(b));
				at += 3;
			} else if (tag === OUTLINE.QUAD) {
				path.quadTo(px(a), py(b), px(outlines[at + 3] as number), py(outlines[at + 4] as number));
				at += 5;
			} else if (tag === OUTLINE.CUBIC) {
				path.cubicTo(
					px(a),
					py(b),
					px(outlines[at + 3] as number),
					py(outlines[at + 4] as number),
					px(outlines[at + 5] as number),
					py(outlines[at + 6] as number),
				);
				at += 7;
			} else {
				path.close();
				at += 1;
			}
		}
	}
}
