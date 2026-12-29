/**
 * The glyphs of the Gate of Demons: where they are carved in a room, and what each one is doing since somebody last stepped on
 * it. One lights, a column of fire comes out of it, and it cools down before it can light again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The glyphs: how many a room has and the pixels between two, how near its middle a step lights one, the seconds it is lit
 * before the column, the ones the column lasts and the ones it cools for, how wide it is, its power on the first floor, the
 * seconds it leaves somebody burning for, and what it multiplies on foes.
 */
export const GLYPHS = {
	least: 3,
	most: 5,
	apart: 48,
	step: 10,
	warning: 1.2,
	lasts: 0.6,
	cools: 2.6,
	radius: 16,
	power: 1.3,
	burn: 1,
	foes: 1.5,
} as const;

/** The glyphs of a room, by the middle of each. */
export interface Glyphs {
	things: ReadonlyArray<Vector>;
}

/** What a glyph is doing: dark, lit, under its column of fire, or cooling down. The share is how much of it is over. */
export interface GlyphState {
	kind: "dark" | "lit" | "burning" | "cooling";
	share: number;
}

/** The second of the visit each glyph of a room was last stepped on at. */
const LIT = new WeakMap<Glyphs, Map<number, number>>();

/** Carves some glyphs in the free floor of a room, or none where fewer than the least fit. */
export function layGlyphs({ free }: Laying, random: SeededRandom): Glyphs | null {
	let places = free.flatMap((row, y) =>
		Array.from(row).flatMap((tile, x): Vector[] =>
			tile === "." ? [{ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }] : [],
		),
	);
	let most = random.int(GLYPHS.least, GLYPHS.most);
	let things: Vector[] = [];
	while (things.length < most && places.length > 0) {
		let next = random.pick(places);
		things.push(next);
		places = places.filter(({ x, y }) => Math.hypot(x - next.x, y - next.y) >= GLYPHS.apart);
	}
	return things.length < GLYPHS.least ? null : { things };
}

/** Lights a glyph at a second of the visit. */
export function lightGlyph(laid: Glyphs, index: number, at: number): void {
	let lit = LIT.get(laid) ?? new Map<number, number>();
	LIT.set(laid, lit);
	lit.set(index, at);
}

/** What a glyph is doing at a second of the visit; one lit in an earlier visit is dark again. */
export function glyphAt(laid: Glyphs, index: number, clock: number): GlyphState {
	let since = clock - (LIT.get(laid)?.get(index) ?? Infinity);
	if (since < 0) return { kind: "dark", share: 0 };
	let { cools, lasts, warning } = GLYPHS;
	if (since < warning) return { kind: "lit", share: since / warning };
	if (since < warning + lasts) return { kind: "burning", share: (since - warning) / lasts };
	let left = since - warning - lasts;
	return left < cools ? { kind: "cooling", share: left / cools } : { kind: "dark", share: 0 };
}
