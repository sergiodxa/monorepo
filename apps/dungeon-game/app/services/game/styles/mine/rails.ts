/**
 * The rails of the mine: where a line of them fits in a room, and where its cart is at each moment. The clock
 * of the room moves it, so it is always where the player who watches it expects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The cart: the seconds between one pass and the next, how long the bell and the rail warn before each, its speed
 * in pixels each second, half of its width, and what it does to whoever is on the rail.
 */
export const CART = {
	every: 7.5,
	first: 3.5,
	warning: 1.6,
	speed: 200,
	half: 11,
	power: 1.7,
	drag: 34,
	chance: 0.8,
} as const;

/** A line of rails from one wall of a room to the opposite one. */
export interface Rails {
	/** Whether it goes across the room or down it. */
	along: "x" | "y";
	/** The row or the column of tiles it takes. */
	line: number;
	/** Its first tile and its last, along the way it goes. */
	from: number;
	to: number;
	/** Whether the first cart comes from the last tile. */
	isBack: boolean;
}

/** What the cart is doing: far away, about to come, or on the rails. */
export type CartState =
	| { kind: "away" }
	/** How much of the warning is over, from 0 to 1, and the side it will come from. */
	| { kind: "coming"; share: number; way: 1 | -1 }
	| { kind: "running"; at: Vector; way: 1 | -1; pass: number };

/** The first and the last tile of a line of a room that is free from wall to wall, or null. */
function spanOf(tiles: string, free: string): { from: number; to: number } | null {
	let from = tiles.indexOf(".");
	let to = tiles.lastIndexOf(".");
	if (from < 0 || to - from < 6) return null;
	let isFree = Array.from(free.slice(from, to + 1)).every((tile) => tile === ".");
	return isFree ? { from, to } : null;
}

/** The tiles of a column, from the top. */
function columnOf(rows: ReadonlyArray<string>, column: number): string {
	return rows.map((row) => row[column]).join("");
}

/** Lays one line of rails where a whole row or a whole column of a room has nothing in the way. */
export function layRails({ free, tiles }: Laying, random: SeededRandom): Rails | null {
	if (!random.bool(CART.chance)) return null;
	let isBack = random.bool(0.5);
	let across = tiles.flatMap((row, line): Rails[] => {
		let span = spanOf(row, free[line]!);
		return span === null ? [] : [{ along: "x", line, ...span, isBack }];
	});
	let down = Array.from(tiles[0]!).flatMap((_, line): Rails[] => {
		let span = spanOf(columnOf(tiles, line), columnOf(free, line));
		return span === null ? [] : [{ along: "y", line, ...span, isBack }];
	});
	let lines = [...across, ...down];
	return lines.length === 0 ? null : random.pick(lines);
}

/** A point of the rails, by its distance in pixels along the room, at the height feet stand on them. */
export function pointOf({ along, line }: Rails, far: number): Vector {
	let middle = (line + 0.5) * TILE;
	return along === "x" ? { x: far, y: middle + 3 } : { x: middle, y: far };
}

/** What the cart is doing some seconds after the character came into the room. */
export function cartAt(rails: Rails, time: number): CartState {
	let pass = Math.floor((time - CART.first + CART.warning) / CART.every);
	if (pass < 0) return { kind: "away" };
	let since = time - CART.first - pass * CART.every;
	let way: 1 | -1 = (pass % 2 === 0) === rails.isBack ? -1 : 1;
	if (since < 0) return { kind: "coming", share: 1 + since / CART.warning, way };
	let begins = rails.from * TILE - CART.half;
	let ends = (rails.to + 1) * TILE + CART.half;
	let gone = since * CART.speed;
	if (gone > ends - begins) return { kind: "away" };
	return {
		kind: "running",
		at: pointOf(rails, way === 1 ? begins + gone : ends - gone),
		way,
		pass,
	};
}
