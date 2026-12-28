/**
 * Paints the ground of a square of the map, pixel by pixel: grass that dries in patches, earth, rock and
 * water with its shore. Everything comes from the place on the map, so two squares meet without a line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { color as parseColor } from "@sdxc/raster";

import { TILE } from "./draw";
import { hash, noise, rough, smooth } from "./material";

/** A color from 0 to 1. */
type Paint = [red: number, green: number, blue: number];

/** One kind of ground, as its pack describes it. */
export interface Land {
	/** The ground, and its lighter and darker stains. */
	colors: string[];
	isLiquid: boolean;
	/** Whether nothing is built on it, which shows as broken stone. */
	isRocky: boolean;
}

/** The square to paint. */
export interface Plot {
	/** Its first tile, and the tiles on each side. */
	left: number;
	top: number;
	side: number;
	/** The pixels of the drawing for each pixel of the page. */
	scale: number;
	/** The pixels of the page it paints beyond its edges, for the next square to lie on. */
	seam: number;
	lands: Land[];
	/** The land under everything else. */
	base: number;
	/** Which land a tile is. */
	landAt(x: number, y: number): number;
}

/** A land with its colors ready to mix. */
interface Ready {
	base: Paint;
	light: Paint;
	dark: Paint;
	isLiquid: boolean;
	isRocky: boolean;
	isGreen: boolean;
}

/** Tiles around a square whose land may still melt into it. */
const AROUND = 2;

/** The wet sand at the edge of water. */
const SAND: Paint = [0.72, 0.6, 0.4];

/** Foam where water meets the shore. */
const FOAM: Paint = [0.86, 0.92, 0.92];

function readyOf({ colors, isLiquid, isRocky }: Land): Ready {
	let paints = colors.map((name): Paint => {
		let { b, g, r } = parseColor(name);
		return [r, g, b];
	});
	let base = paints[0] ?? [0.5, 0.5, 0.5];
	return {
		base,
		light: paints[1] ?? base,
		dark: paints[2] ?? base,
		isLiquid,
		isRocky,
		isGreen: !isLiquid && base[1] > base[0],
	};
}

/** Mixes a color into another one, in place. */
function mix(into: Paint, other: Paint, share: number): void {
	into[0] += (other[0] - into[0]) * share;
	into[1] += (other[1] - into[1]) * share;
	into[2] += (other[2] - into[2]) * share;
}

/** Multiplies a color, in place. */
function dye(into: Paint, red: number, green: number, blue: number): void {
	into[0] *= red;
	into[1] *= green;
	into[2] *= blue;
}

/** What changes slowly over the ground, from 0 to 1. */
interface Lie {
	/** Which of its colors it takes. */
	wide: number;
	/** How little grows there. */
	poor: number;
}

/** The knots of the net for each tile. */
const KNOTS = 6;

/** Slow noise over a square, worked out on a net and smoothed between its knots. */
class Net {
	readonly #values: Float32Array;
	readonly #wide: number;

	constructor(
		private readonly left: number,
		private readonly top: number,
		side: number,
		valueAt: (x: number, y: number) => number,
	) {
		this.#wide = (side + 2) * KNOTS + 2;
		this.#values = new Float32Array(this.#wide * this.#wide);
		for (let index = 0; index < this.#values.length; index++) {
			let [column, row] = [index % this.#wide, Math.floor(index / this.#wide)];
			this.#values[index] = valueAt(left - 1 + column / KNOTS, top - 1 + row / KNOTS);
		}
	}

	at(x: number, y: number): number {
		let [u, v] = [(x - this.left + 1) * KNOTS, (y - this.top + 1) * KNOTS];
		let [column, row] = [Math.floor(u), Math.floor(v)];
		let [dx, dy] = [u - column, v - row];
		let index = row * this.#wide + column;
		let values = this.#values;
		let one = values[index]! + (values[index + 1]! - values[index]!) * dx;
		index += this.#wide;
		let two = values[index]! + (values[index + 1]! - values[index]!) * dx;
		return one + (two - one) * dy;
	}
}

/** Solid ground at a place. */
function soilAt(x: number, y: number, land: Ready, { poor, wide }: Lie, out: Paint): void {
	out[0] = land.dark[0];
	out[1] = land.dark[1];
	out[2] = land.dark[2];
	mix(out, land.base, smooth(0.28, 0.5, wide));
	mix(out, land.light, smooth(0.5, 0.75, wide));
	if (land.isGreen) {
		/** Grass dries where the ground is poor, down to the earth in the worst of it. */
		let dry = poor + (noise(x * 3.4, y * 3.4) - 0.5) * 0.16;
		let share = smooth(0.46, 0.68, dry);
		dye(out, 1.02 + share * 0.46, 0.97 + share * 0.13, 0.98 + share * 0.3);
	} else dye(out, 1.14, 1.07, 0.99);
	let fine = noise(x * 34, y * 34) * 0.6 + noise(x * 61 + 5, y * 61) * 0.4;
	let lump = noise(x * 6.5, y * 6.5 + 31);
	let shade = 0.76 + fine * 0.3 + lump * 0.2;
	if (land.isRocky) shade *= crackedAt(x, y);
	dye(out, shade, shade, shade);
}

/** The light on broken slabs: each its own, with dark joints. */
function crackedAt(x: number, y: number): number {
	let [u, v] = [x * 1.9 + noise(x * 2, y * 2) * 0.7, y * 1.9 + noise(x * 2 + 9, y * 2) * 0.7];
	let [column, row] = [Math.floor(u), Math.floor(v)];
	let [near, next, own] = [9, 9, 0];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			let [cellX, cellY] = [column + dx, row + dy];
			let toX = cellX + hash(cellX, cellY) - u;
			let toY = cellY + hash(cellY + 91, cellX) - v;
			let far = toX * toX + toY * toY;
			if (far < near) {
				next = near;
				near = far;
				own = hash(cellX + 17, cellY + 5);
			} else if (far < next) next = far;
		}
	}
	return (
		(0.62 + smooth(0.01, 0.13, Math.sqrt(next) - Math.sqrt(near)) * 0.38) * (0.84 + own * 0.36)
	);
}

/** Water at a place, deeper the further it is from its shore. */
function waterAt(x: number, y: number, land: Ready, deep: number, out: Paint): void {
	out[0] = land.light[0] * 1.08;
	out[1] = land.light[1] * 1.12;
	out[2] = land.light[2] * 1.06;
	mix(out, land.base, smooth(0.5, 0.75, deep));
	mix(out, land.dark, smooth(0.75, 1, deep) * 0.8);
	/** Ripples lie level on the page, which is across the tiles. */
	let [level, down] = [x - y, x + y];
	let wave = noise(level * 1.6 + noise(down, level) * 2, down * 8);
	let small = noise(level * 5, down * 21 + 4);
	let shade = 0.84 + wave * 0.2 + small * 0.12;
	dye(out, shade, shade, shade);
	mix(out, FOAM, smooth(0.8, 0.95, wave * 0.6 + small * 0.4) * 0.35);
}

/**
 * Paints a square, a diamond on its drawing with its first tile at the top.
 * @yields Nothing, after each few rows, so whoever calls can let go of the thread.
 */
export function* paintPlot(
	plot: Plot,
	data: Uint8ClampedArray,
	width: number,
	height: number,
): Generator<void> {
	let { base, left, scale, side, top } = plot;
	let lands = plot.lands.map(readyOf);
	let wide = side + AROUND * 2;
	let kinds = new Uint8Array(wide * wide);
	for (let index = 0; index < kinds.length; index++) {
		let x = left - AROUND + (index % wide);
		kinds[index] = plot.landAt(x, top - AROUND + Math.floor(index / wide));
	}
	let others = lands.map((_, kind) => kind).filter((kind) => kind !== base && kinds.includes(kind));
	/** How much of a land there is around a place, from the four tiles nearest to it. */
	let shareOf = (kind: number, x: number, y: number): number => {
		let [u, v] = [
			Math.max(0, Math.min(wide - 1.001, x - left + AROUND - 0.5)),
			Math.max(0, Math.min(wide - 1.001, y - top + AROUND - 0.5)),
		];
		let [column, row] = [Math.floor(u), Math.floor(v)];
		let [dx, dy] = [u - column, v - row];
		let at = row * wide + column;
		return (
			(kinds[at] === kind ? (1 - dx) * (1 - dy) : 0) +
			(kinds[at + 1] === kind ? dx * (1 - dy) : 0) +
			(kinds[at + wide] === kind ? (1 - dx) * dy : 0) +
			(kinds[at + wide + 1] === kind ? dx * dy : 0)
		);
	};
	let net = (valueAt: (x: number, y: number) => number) => new Net(left, top, side, valueAt);
	let wides = net((x, y) => rough(x * 0.42 + 13, y * 0.42));
	let poors = net((x, y) => rough(x * 0.24 + 60, y * 0.24 + 9));
	let acrosses = net((x, y) => (rough(x * 0.9, y * 0.9 + 20) - 0.5) * 1.3);
	let downs = net((x, y) => (rough(x * 0.9 + 40, y * 0.9) - 0.5) * 1.3);
	let lie: Lie = { wide: 0, poor: 0 };
	let own: Paint = [0, 0, 0];
	let other: Paint = [0, 0, 0];
	let edge = plot.seam / 20 + 1 / (16 * scale);
	for (let row = 0; row < height; row++) {
		if (row % 8 === 7) yield;
		for (let column = 0; column < width; column++) {
			let across = (column + 0.5 - width / 2) / ((TILE.width / 2) * scale);
			let down = ((row + 0.5) / scale - plot.seam) / (TILE.height / 2);
			let [inX, inY] = [(across + down) / 2, (down - across) / 2];
			/** The corners of the drawing, which other squares cover. */
			if (inX < -edge || inY < -edge || inX > side + edge || inY > side + edge) continue;
			let [x, y] = [left + inX, top + inY];
			lie.wide = wides.at(x, y);
			lie.poor = poors.at(x, y);
			soilAt(x, y, lands[base]!, lie, own);
			if (others.length > 0) {
				let [warpX, warpY] = [x + acrosses.at(x, y), y + downs.at(x, y)];
				let ragged = (noise(x * 7, y * 7) - 0.5) * 0.24 + (noise(x * 23, y * 23) - 0.5) * 0.16;
				for (let kind of others) {
					let share = shareOf(kind, warpX, warpY);
					if (share <= 0.05) continue;
					let land = lands[kind]!;
					if (land.isLiquid) {
						let grain = 0.86 + noise(x * 34, y * 34) * 0.24;
						other[0] = SAND[0] * grain;
						other[1] = SAND[1] * grain;
						other[2] = SAND[2] * grain;
						mix(own, other, smooth(0.16, 0.36, share + ragged * 0.6));
						if (share < 0.36) continue;
						waterAt(x, y, land, share, other);
						mix(own, other, smooth(0.4, 0.5, share));
						mix(own, FOAM, smooth(0.4, 0.43, share) * smooth(0.49, 0.44, share) * 0.5);
					} else {
						soilAt(x, y, land, lie, other);
						mix(own, other, smooth(0.2, 0.74, share + ragged * 1.5));
					}
				}
			}
			let index = (row * width + column) * 4;
			data[index] = own[0] * 255;
			data[index + 1] = own[1] * 255;
			data[index + 2] = own[2] * 255;
			data[index + 3] = 255;
		}
	}
	/** Blades of grass and small stones, where the drawing is fine enough to hold them. */
	if (scale < 1) return;
	for (let y = top - 1; y < top + side + 1; y++) {
		for (let x = left - 1; x < left + side + 1; x++) {
			if (x < left - AROUND || y < top - AROUND) continue;
			let kind = kinds[(y - top + AROUND) * wide + x - left + AROUND]!;
			let land = lands[kind]!;
			if (land.isLiquid || kind !== base) continue;
			for (let mark = 0; mark < 4; mark++) {
				let salt = hash(x * 4 + mark, y);
				if (salt > 0.42) continue;
				let place = { x: x + hash(x + 7, y * 4 + mark), y: y + hash(x * 4 + mark, y + 50) };
				stamp(plot, data, width, height, place, land, salt / 0.42);
			}
		}
	}
}

/** Draws a tuft of grass, or a stone where nothing grows. */
function stamp(
	{ left, scale, seam, top }: Plot,
	data: Uint8ClampedArray,
	width: number,
	height: number,
	place: { x: number; y: number },
	land: Ready,
	salt: number,
): void {
	let [x, y] = [place.x - left, place.y - top];
	let middle = width / 2 + (x - y) * (TILE.width / 2) * scale;
	let foot = ((x + y) * (TILE.height / 2) + seam) * scale;
	let dot = (column: number, row: number, paint: Paint, light: number, share: number) => {
		let [atX, atY] = [Math.round(middle + column), Math.round(foot + row)];
		if (atX < 0 || atY < 0 || atX >= width || atY >= height) return;
		let index = (atY * width + atX) * 4;
		if (data[index + 3] === 0) return;
		for (let part = 0; part < 3; part++) {
			let now = data[index + part]!;
			data[index + part] = now + (paint[part]! * light * 255 - now) * share;
		}
	};
	if (land.isGreen) {
		for (let blade = 0; blade < 6; blade++) {
			let lean = (blade - 2.5) * 0.45 + (hash(blade, salt * 999) - 0.5) * 0.6;
			let tall = (2.6 + hash(blade + 9, salt * 999) * 3) * scale;
			for (let step = 0; step < tall; step++) {
				let part = step / tall;
				let light = 0.62 + part * 0.62;
				dot(
					(blade - 2.5) * 0.8 * scale + lean * part * 2.4 * scale,
					-step,
					land.light,
					light,
					0.72,
				);
			}
		}
		return;
	}
	let radius = (0.8 + salt * 1.7) * scale;
	for (let row = -radius; row <= radius; row++) {
		for (let column = -radius * 1.4; column <= radius * 1.4; column++) {
			let far = (column / (radius * 1.4)) ** 2 + (row / radius) ** 2;
			if (far > 1) continue;
			let light = 0.98 - (column / radius) * 0.18 - (row / radius) * 0.24;
			dot(column, row, land.light, light, 0.85);
			if (row > 0) dot(column + radius * 0.5, row + radius * 0.5, land.dark, 0.6, 0.35);
		}
	}
}
