/**
 * The gusts of the Harpies' Nest: a lane of the floor the wind blows along by the clock of the room, always the
 * same way, with a whistle before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The gusts: the seconds from one to the next, how long the whistle warns before each and how long it blows, its speed
 * in pixels each second, and the size of its lane in tiles.
 */
export const GUSTS = {
	every: 7,
	first: 3,
	warning: 1.2,
	blows: 1.6,
	speed: 96,
	wide: 2,
	long: 7,
	chance: 0.85,
} as const;

/** A lane of a room the wind goes along. */
export interface Lane {
	/** Whether it goes across the room or down it. */
	along: "x" | "y";
	/** The first row or column of tiles it takes. */
	line: number;
	/** Its first tile and its last. */
	from: number;
	to: number;
	/** Whether it blows toward its first tile. */
	isBack: boolean;
}

/** What the wind is doing. */
export type GustState =
	| { kind: "still" }
	/** How much of the whistle is over, from 0 to 1. */
	| { kind: "whistling"; share: number }
	/** How much of the gust is over, from 0 to 1. */
	| { kind: "blowing"; share: number };

/** The longest stretch in a row where every one of some lines is free. */
function stretchOf(lines: ReadonlyArray<string>): { from: number; to: number } | null {
	let best: { from: number; to: number } | null = null;
	let from = 0;
	for (let index = 0; index <= lines[0]!.length; index++) {
		if (index < lines[0]!.length && lines.every((line) => line[index] === ".")) continue;
		let length = index - from;
		if (length >= GUSTS.long && (best === null || length > best.to - best.from + 1))
			best = { from, to: index - 1 };
		from = index + 1;
	}
	return best;
}

/** Lays a lane where two rows or two columns together have nothing in the way. */
export function layLane({ free }: Laying, random: SeededRandom): Lane | null {
	if (!random.bool(GUSTS.chance)) return null;
	let isBack = random.bool(0.5);
	let columns = Array.from(free[0]!, (_, x) => free.map((row) => row[x]).join(""));
	let lanesIn = (lines: ReadonlyArray<string>, along: "x" | "y"): Lane[] =>
		lines.flatMap((_, line) => {
			let lane = lines.slice(line, line + GUSTS.wide);
			let stretch = lane.length < GUSTS.wide ? null : stretchOf(lane);
			return stretch === null ? [] : [{ along, line, ...stretch, isBack }];
		});
	let lanes = [...lanesIn(free, "x"), ...lanesIn(columns, "y")];
	return lanes.length === 0 ? null : random.pick(lanes);
}

/** The way the wind of a lane goes. */
export function wayOf({ along, isBack }: Lane): Vector {
	let way = isBack ? -1 : 1;
	return along === "x" ? { x: way, y: 0 } : { x: 0, y: way };
}

/** The edges of a lane, in pixels. */
export function areaOf({ along, from, line, to }: Lane): {
	left: number;
	top: number;
	right: number;
	bottom: number;
} {
	let [start, end] = [from * TILE, (to + 1) * TILE];
	let [near, far] = [line * TILE, (line + GUSTS.wide) * TILE];
	return along === "x"
		? { left: start, top: near, right: end, bottom: far }
		: { left: near, top: start, right: far, bottom: end };
}

/** Whether somebody stands in a lane. */
export function isInLane(lane: Lane, { x, y }: Vector): boolean {
	let { bottom, left, right, top } = areaOf(lane);
	return x >= left && x <= right && y >= top && y <= bottom;
}

/** What the wind does some seconds after the character came into the room. */
export function gustAt(time: number): GustState {
	let since = time - GUSTS.first;
	let turn = Math.floor((since + GUSTS.warning) / GUSTS.every);
	if (turn < 0) return { kind: "still" };
	let gone = since - turn * GUSTS.every;
	if (gone < 0) return { kind: "whistling", share: 1 + gone / GUSTS.warning };
	return gone > GUSTS.blows ? { kind: "still" } : { kind: "blowing", share: gone / GUSTS.blows };
}
