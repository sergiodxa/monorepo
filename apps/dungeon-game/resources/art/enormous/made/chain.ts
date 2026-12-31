/**
 * A chain from one wall to the other. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { grain } from "../../sketch";
import { carve, materialOf, round } from "../shading";

/** The chain: how far apart two links that look the same are, and the measures of one of each. */
const CHAIN = { every: 128, middle: 54, long: 47, high: 32, hole: 15, thin: 30, bar: 10 } as const;

/** How far a point is from the outside of a link seen from the front, and from its hole, as a long ring. */
function ringAt(off: number, down: number): number {
	let straight = CHAIN.long - CHAIN.high;
	return Math.hypot(Math.max(0, Math.abs(off) - straight), down);
}

/** The light of the chain, stretched from one wall to the other: a link from the front, and the next from its edge. */
const chainAt: Relief = (x, y) => {
	let link = Math.round(x / CHAIN.every) * CHAIN.every;
	let off = x - link;
	let down = y - CHAIN.middle;
	let rust = grain(x >> 2, y >> 2, 71) > 0.84 ? 0.14 : 0;
	let edge = CHAIN.every / 2 - Math.abs(off);
	let isOver = edge < CHAIN.thin && Math.abs(down) < CHAIN.bar;
	if (isOver) return round(down / CHAIN.bar, 0.95) - rust;
	let far = ringAt(off, down);
	if (far >= CHAIN.high || far <= CHAIN.hole) return null;
	let across = ((far - CHAIN.hole) / (CHAIN.high - CHAIN.hole)) * 2 - 1;
	return round(down < 0 ? -across : across, 0.9) - rust - (down > 0 ? 0.16 : 0);
};

/** A chain from one wall to the other. */
export const chain: Enormous = {
	draw: () => carve(8, chainAt, true),
	palette: materialOf(["#1f1c2a", "#3a384a", "#5a5a6c", "#808294", "#a9adba", "#d4d9e0"]),
};
