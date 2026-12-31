/**
 * The blocks of a file, written in the order the format asks: the screen with its color table, how
 * many times it plays, and each image with its time. What goes in them is decided elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Palette } from "./palette.js";

/** A rectangle of the canvas. */
export interface Area {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** What the file says about an image besides its pixels. */
export interface Control {
	/** Hundredths of a second. */
	delay: number;
	/** Whether its place is made transparent before the next image. */
	isCleared: boolean;
	/** The color number that shows what is under it, or -1. */
	transparent: number;
}

/** The two bytes of a number, the low one first. */
function pair(value: number): [number, number] {
	return [value & 0xff, value >> 8];
}

/** The start of a file: its signature, size and color table. */
export function screen(width: number, height: number, palette: Palette): Uint8Array {
	let { depth } = palette;
	let table = palette.table();
	let bytes = new Uint8Array(13 + table.length);
	bytes.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, ...pair(width), ...pair(height)]);
	bytes[10] = 0x80 | ((depth - 1) << 4) | (depth - 1);
	bytes.set(table, 13);
	return bytes;
}

/** The block that says how many times to repeat, where 0 is without end. */
export function repeat(times: number): Uint8Array {
	let name = Array.from("NETSCAPE2.0", (letter) => letter.charCodeAt(0));
	return Uint8Array.of(0x21, 0xff, 11, ...name, 3, 1, ...pair(times), 0);
}

/** The block before an image, with its time and transparency. */
export function control({ delay, isCleared, transparent }: Control): Uint8Array {
	let flags = ((isCleared ? 2 : 1) << 2) | (transparent >= 0 ? 1 : 0);
	return Uint8Array.of(0x21, 0xf9, 4, flags, ...pair(delay), Math.max(0, transparent), 0);
}

/** The start of an image: where it goes. */
export function descriptor({ height, width, x, y }: Area): Uint8Array {
	return Uint8Array.of(0x2c, ...pair(x), ...pair(y), ...pair(width), ...pair(height), 0);
}

/** The end of a file. */
export function trailer(): Uint8Array {
	return Uint8Array.of(0x3b);
}
