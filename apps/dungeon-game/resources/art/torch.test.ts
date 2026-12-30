/**
 * The flame the character carries moves and warms, and never changes what they can count on seeing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Pixels } from "./sprite";

import { DETAIL } from "./sprite";
import { MOMENTS, paintFlame, paintWarmth, REACH } from "./torch";

/** How strong a light is at each pixel between two distances from its middle, in units. */
function strengthsIn({ data, width }: Pixels, from: number, to: number): number[] {
	let found: number[] = [];
	for (let y = 0; y < width; y++) {
		for (let x = 0; x < width; x++) {
			let far = Math.hypot(x + 0.5 - width / 2, y + 0.5 - width / 2) / DETAIL;
			if (far >= from && far < to) found.push(data[(y * width + x) * 4 + 3]!);
		}
	}
	return found;
}

/** The average of some numbers. */
function mean(values: number[]): number {
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

const FLAME = MOMENTS.map(paintFlame);

test("every moment of the flame shows whole what the character has to see, and nothing past its end", () => {
	for (let moment of FLAME) {
		expect(moment.width).toBe(REACH.end * 2 * DETAIL);
		expect(Math.min(...strengthsIn(moment, 0, REACH.whole))).toBe(255);
		expect(Math.max(...strengthsIn(moment, REACH.end, 200))).toBe(0);
	}
});

test("the edge of the flame moves, and opens about the same at every moment", () => {
	let edges = FLAME.map((moment) => strengthsIn(moment, REACH.whole, REACH.end));
	let opens = edges.map(mean);
	expect(Math.max(...opens) - Math.min(...opens)).toBeLessThan(3);
	for (let [index, edge] of edges.entries()) {
		let next = edges[(index + 1) % edges.length]!;
		expect(edge.filter((value, at) => value !== next[at]).length).toBeGreaterThan(200);
	}
});

test("the color of the flame is warm, faint, and strongest around the character", () => {
	let warmth = paintWarmth();
	let [near, far] = [mean(strengthsIn(warmth, 0, 20)), mean(strengthsIn(warmth, 80, 100))];
	expect(near).toBeGreaterThan(far * 2);
	expect(near).toBeLessThan(255 * 0.2);
	expect(warmth.data[0 + (200 * 400 + 200) * 4]!).toBeGreaterThan(200);
});
