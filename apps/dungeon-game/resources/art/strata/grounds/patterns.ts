/**
 * The drawings a ground of the dungeon can have: slabs, boards, bricks, cobbles, earth and the rest. Each is a rule
 * for every pixel in very few tones, and repeats without a seam so one swatch covers a room of any size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../../sketch";

/** The side of a swatch, in pixels. Every piece of a drawing has a size that goes into it a whole number of times. */
export const SWATCH = 192;

/** The tones of a ground: its joints, a shade, the body of its pieces and their lit edge. A dot shows what is under it. */
export type Tone = "." | "0" | "1" | "2" | "3";

/** The tone of a ground at a pixel of its swatch. */
export type Pattern = (x: number, y: number) => Tone;

/** A size a swatch can be cut in. */
type Cut = 8 | 12 | 16 | 24 | 32 | 48 | 64 | 96 | 192;

/** The remainder that stays positive, so what goes past an edge comes back by the other one. */
function wrap(value: number, size: number): number {
	return ((value % size) + size) % size;
}

/** Soft noise from 0 to 1 over a swatch, decided every so many pixels. */
function cloud(x: number, y: number, step: Cut, salt: number): number {
	let ease = (share: number) => share * share * (3 - 2 * share);
	let points = SWATCH / step;
	let at = (column: number, row: number) => grain(wrap(column, points), wrap(row, points), salt);
	let [column, row] = [Math.floor(x / step), Math.floor(y / step)];
	let [across, down] = [ease(x / step - column), ease(y / step - row)];
	let mix = (one: number, other: number, share: number) => one + (other - one) * share;
	return mix(
		mix(at(column, row), at(column + 1, row), across),
		mix(at(column, row + 1), at(column + 1, row + 1), across),
		down,
	);
}

/** Loose ground: soft stains of a shade, with the odd pebble. */
export function loose(salt: number): Pattern {
	return (x, y) => {
		let pebble = grain(x >> 1, y >> 1, salt);
		if (pebble > 0.988) return "3";
		if (pebble < 0.008) return "0";
		return cloud(x, y, 16, salt + 1) < 0.34 ? "1" : "2";
	};
}

/** Slabs in rows of uneven lengths, with a share of them gone over what is under them. */
export function slabs(
	{ high, wide }: { high: Cut; wide: Cut },
	{ gone = 0, under = () => "1" }: { gone?: number; under?: Pattern } = {},
): Pattern {
	return (x, y) => {
		let row = Math.floor(y / high);
		let along = wrap(x + Math.floor(grain(row, 0, 701) * wide), SWATCH);
		let index = Math.floor(along / wide);
		let cut = Math.floor(wide * (0.3 + grain(index, row, 702) * 0.4));
		let within = along % wide;
		let isSecond = within >= cut;
		let [across, length] = isSecond ? [within - cut, wide - cut] : [within, cut];
		let down = y % high;
		let piece = index * 2 + (isSecond ? 1 : 0);
		if (grain(piece, row, 703) < gone) return under(x, y);
		let corner = Math.min(across, length - across) + Math.min(down, high - down);
		if (gone > 0 && corner < grain(piece, row, 704) * 7) return under(x, y);
		if (across === 0 || down === 0) return "0";
		if (across === length - 1 || down === high - 1) return "1";
		if (across === 1 || down === 1) return "3";
		let lean = (grain(piece, row, 708) - 0.5) * 1.6;
		let split = Math.round(length / 2 + (down - high / 2) * lean + Math.sin(down * 0.8) * 1.5);
		if (grain(piece, row, 705) < 0.12 && across === split && down < high * 0.7) return "0";
		return grain(piece, row, 707) < 0.25 ? "1" : "2";
	};
}

/** Bricks of one size, each course half a brick away from the one before. */
export function bricks({ high, wide }: { high: Cut; wide: Cut }): Pattern {
	return (x, y) => {
		let row = Math.floor(y / high);
		let along = wrap(x + (row % 2) * (wide / 2), SWATCH);
		let [across, down] = [along % wide, y % high];
		if (across === 0 || down === 0) return "0";
		if (across === 1 || down === 1) return "3";
		return grain(Math.floor(along / wide), row, 715) < 0.3 ? "1" : "2";
	};
}

/** Boards along a room, whose ends never line up, each with its nails. */
export function boards(high: 12 | 16 | 24 = 12): Pattern {
	return (x, y) => {
		let row = Math.floor(y / high);
		let down = y % high;
		let along = wrap(x + Math.floor(grain(row, 1, 711) * 96), SWATCH);
		let within = along % 96;
		if (down === high - 1 || within === 0) return "0";
		if (down === 0) return "3";
		if ((within === 4 || within === 91) && (down === 3 || down === high - 4)) return "0";
		if (grain(x >> 4, y, 712) < 0.14) return "1";
		return grain(Math.floor(along / 96), row, 713) < 0.35 ? "1" : "2";
	};
}

/** Short boards or bricks laid in a zigzag, each course leaning the other way. */
export function herringbone(): Pattern {
	return (x, y) => {
		let course = Math.floor(x / 24);
		let within = x % 24;
		let slope = wrap(y + (course % 2 === 0 ? within : 23 - within), SWATCH);
		if (within === 0 || slope % 12 === 0) return "0";
		if (slope % 12 === 1) return "3";
		return grain(Math.floor(slope / 12), course, 731) < 0.35 ? "1" : "2";
	};
}

/** Square tiles that alternate their body and its shade. */
export function checks(size: 16 | 24 | 32 | 48): Pattern {
	return (x, y) => {
		let [across, down] = [x % size, y % size];
		if (across === 0 || down === 0) return "0";
		if (across === 1 || down === 1) return "3";
		return (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0 ? "1" : "2";
	};
}

/** Square tiles laid on a corner, which alternate their body and its shade. */
export function diamonds(size: 24 | 32 | 48): Pattern {
	return (x, y) => {
		let [one, other] = [wrap(x + y, SWATCH), wrap(x - y, SWATCH)];
		let [across, down] = [one % size, other % size];
		if (across < 2 || down < 2) return "0";
		if (across < 4 || down > size - 3) return "3";
		return (Math.floor(one / size) + Math.floor(other / size)) % 2 === 0 ? "1" : "2";
	};
}

/** Stones or cracked ground around points scattered in squares of a size; rounder ones leave wider joints. */
export function stones(
	size: 16 | 24 | 32 | 48,
	{ joint = 1.5, salt = 751, under = "0" }: { joint?: number; salt?: number; under?: Tone } = {},
): Pattern {
	let points = SWATCH / size;
	let middles = Array.from({ length: points * points }, (_, index) => {
		let [across, down] = [index % points, Math.floor(index / points)];
		return {
			x: (0.18 + grain(across, down, salt) * 0.64) * size,
			y: (0.18 + grain(across, down, salt + 1) * 0.64) * size,
			tone: grain(across, down, salt + 2),
		};
	});
	return (x, y) => {
		let [column, row] = [Math.floor(x / size), Math.floor(y / size)];
		let [near, next, tone, lean] = [Infinity, Infinity, 0, 0];
		for (let line = row - 1; line <= row + 1; line++) {
			for (let at = column - 1; at <= column + 1; at++) {
				let middle = middles[wrap(line, points) * points + wrap(at, points)]!;
				let left = at * size + middle.x;
				let top = line * size + middle.y;
				let far = Math.sqrt((x - left) ** 2 + (y - top) ** 2);
				if (far < near) {
					next = near;
					near = far;
					tone = middle.tone;
					lean = left - x + top - y;
				} else if (far < next) next = far;
			}
		}
		let edge = next - near;
		if (edge < joint) return under;
		if (edge < joint + 1.6) return lean > 0 ? "3" : "1";
		return tone < 0.28 ? "1" : "2";
	};
}

/** Six-sided stones that fit each other, as basalt breaks. */
export function hexagons(wide: 24 | 32 | 48 = 32): Pattern {
	let high = wide * 0.75;
	return (x, y) => {
		let middle = Math.floor(y / high);
		let [near, next, lean, piece] = [Infinity, Infinity, 0, 0];
		for (let row = middle - 1; row <= middle + 2; row++) {
			let shift = wrap(row, 2) === 0 ? 0 : wide / 2;
			let column = Math.floor((x - shift) / wide);
			for (let at = column; at <= column + 1; at++) {
				let [left, top] = [at * wide + shift - x, row * high - y];
				let far = Math.sqrt(left ** 2 + top ** 2);
				if (far < near) {
					next = near;
					near = far;
					lean = left + top;
					piece = grain(wrap(at, SWATCH / wide), wrap(row, SWATCH / high), 747);
				} else if (far < next) next = far;
			}
		}
		if (next - near < 2.6) return "0";
		if (next - near < 5) return lean > 0 ? "3" : "1";
		return piece < 0.3 ? "1" : "2";
	};
}

/** Turned earth in furrows that go along the room. */
export function furrows(): Pattern {
	return (x, y) => {
		let down = wrap(y + Math.round(Math.sin((x / SWATCH) * Math.PI * 4) * 1.6), 16);
		if (down === 0) return "0";
		if (down < 3) return "1";
		if (down === 5) return "3";
		return grain(x >> 1, y >> 1, 722) < 0.06 ? "1" : "2";
	};
}

/** Reeds, straw or twigs woven over and under in squares. */
export function weave(size: 12 | 16 | 24 = 16): Pattern {
	return (x, y) => {
		let isAcross = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
		let [along, over] = isAcross ? [x % size, y % size] : [y % size, x % size];
		if (along === 0) return "0";
		let strand = over % 4;
		if (strand === 0) return "1";
		return strand === 1 && along > 2 && along < size - 2 ? "3" : "2";
	};
}

/** Rows of round scales, each over half of the ones under it. */
export function scales(size: 24 | 32 | 48): Pattern {
	return (x, y) => {
		let half = size / 2;
		for (let row = Math.floor(y / half) + 1; row >= Math.floor(y / half) - 1; row--) {
			let along = wrap(x + (wrap(row, 2) === 0 ? 0 : half), size) - half;
			let far = Math.hypot(along, y - row * half + half * 0.1);
			if (y < row * half - half * 0.1 || far > half) continue;
			if (far > half - 1.2) return "0";
			return far > half - 2.6 ? "1" : "2";
		}
		return "2";
	};
}
