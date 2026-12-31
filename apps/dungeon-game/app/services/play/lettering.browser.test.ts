/**
 * Checks what a text written on the canvas leaves on it: letters of the color asked for, as wide as they are
 * measured, standing on their baseline, and a dark edge all around the ones that need it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { widthOf, write, writeEdged } from "./lettering";

/** Where the texts start, and the color they are written in. */
const AT = { x: 5, y: 14 } as const;
const PAINT = "#ffd35a";

/** Draws on a small canvas and answers with the color of each filled pixel by its place. */
function pixelsOf(draw: (context: CanvasRenderingContext2D) => void): Map<string, string> {
	let canvas = document.createElement("canvas");
	canvas.width = 80;
	canvas.height = 24;
	let context = canvas.getContext("2d", { willReadFrequently: true })!;
	draw(context);
	let { data } = context.getImageData(0, 0, canvas.width, canvas.height);
	let pixels = new Map<string, string>();
	for (let index = 0; index < data.length / 4; index++) {
		let [red, green, blue, alpha] = data.subarray(index * 4, index * 4 + 4);
		if (alpha === 0) continue;
		let color = [red!, green!, blue!].map((part) => part.toString(16).padStart(2, "0")).join("");
		pixels.set(`${index % canvas.width},${Math.floor(index / canvas.width)}`, `#${color}`);
	}
	return pixels;
}

/** The places of some pixels as numbers. */
function placesOf(pixels: Map<string, string>): Array<[x: number, y: number]> {
	return Array.from(pixels.keys(), (place) => place.split(",").map(Number) as [number, number]);
}

test("a text ends where its width says and stands on its baseline", () => {
	for (let text of ["Débil", "Weak", "Talos"]) {
		let pixels = pixelsOf((context) => write(context, text, AT, PAINT));
		let columns = placesOf(pixels).map(([x]) => x - AT.x);
		let rows = placesOf(pixels).map(([, y]) => y);

		expect(new Set(pixels.values()), text).toEqual(new Set([PAINT]));
		expect(Math.max(...columns), text).toBeLessThan(widthOf(text));
		expect(Math.max(...columns), text).toBeGreaterThan(widthOf(text) - 4);
		expect(Math.min(...columns), text).toBe(0);
		expect(Math.max(...rows), text).toBe(AT.y - 1);
	}
});

test("an edged text keeps its letters in place and has the dark on every side of them", () => {
	let plain = pixelsOf((context) => write(context, "Jörg", AT, PAINT));
	let edged = pixelsOf((context) => writeEdged(context, "Jörg", AT, PAINT));
	let around = new Set(
		placesOf(plain).flatMap(([x, y]) =>
			[-1, 0, 1].flatMap((across) => [-1, 0, 1].map((down) => `${x + across},${y + down}`)),
		),
	);

	expect(new Set(edged.keys())).toEqual(around);
	for (let [place, color] of edged) expect(color).toBe(plain.has(place) ? PAINT : "#1a1624");
});

test("a text is written again in another color", () => {
	let first = pixelsOf((context) => write(context, "Talos", AT, PAINT));
	let second = pixelsOf((context) => write(context, "Talos", AT, "#5a8cff"));

	expect(new Set(first.values())).toEqual(new Set([PAINT]));
	expect(new Set(second.values())).toEqual(new Set(["#5a8cff"]));
});
