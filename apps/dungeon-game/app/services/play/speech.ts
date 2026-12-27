/**
 * Where the words of somebody on the map go: over their head, inside the window, and clear of the status
 * and of every place an attack is about to land on. Words with no such place wait for one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import type { Area } from "./bubbles";

import { widthOf } from "./lettering";

/** The most units a line of words takes, and the height of each line. */
export const WORDS = { width: 124, line: 11, pad: 5, tail: 4 } as const;

/** How high over somebody's feet their words start, in units. */
const HEAD = 27;

/** How near the edges of the window words get, in units. */
const EDGE = 3;

/** The places words try around somebody, as a grid of steps to each side, up and down, in units. */
const REACH = { x: 12, y: 8, across: 14, up: 14, down: 18 } as const;

/** The size of a box of words, with its tail left out. */
export interface Box {
	width: number;
	height: number;
}

/** Splits a text in lines that fit, never in the middle of a word. */
export function linesOf(text: string, most: number = WORDS.width): string[] {
	let lines: string[] = [];
	for (let word of text.split(" ")) {
		let last = lines.at(-1);
		let joined = last === undefined ? word : `${last} ${word}`;
		if (last === undefined || widthOf(joined) > most) lines.push(word);
		else lines[lines.length - 1] = joined;
	}
	return lines;
}

/** The size of the box that holds some lines. */
export function boxOf(lines: ReadonlyArray<string>): Box {
	return {
		width: Math.max(...lines.map(widthOf)) + WORDS.pad * 2,
		height: lines.length * WORDS.line + WORDS.pad * 2 - 2,
	};
}

/** Whether a box by its upper left corner touches an area. */
function touches({ x, y }: Vector, { height, width }: Box, area: Area): boolean {
	return (
		x < area.right && x + width > area.left && y < area.bottom && y + height + WORDS.tail > area.top
	);
}

/** Every step around somebody, the nearest first. */
const STEPS: ReadonlyArray<Vector> = Array.from(
	{ length: REACH.across * 2 + 1 },
	(_, column) => column - REACH.across,
)
	.flatMap((column) =>
		Array.from({ length: REACH.up + REACH.down + 1 }, (_, row) => ({
			x: column * REACH.x,
			y: (row - REACH.up) * REACH.y,
		})),
	)
	.sort((one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y));

/** What words have to look at to find their place, in units of the window. */
export interface Surroundings {
	screen: Area;
	/** What they never cover: the status and the attacks on their way. */
	never: ReadonlyArray<Area>;
	/** What they leave in sight if they can, as the character and whoever goes along; as few as possible otherwise. */
	better: ReadonlyArray<Area>;
	/** How far from their first place they were a moment ago, which they keep while it is still good. */
	last: Vector | null;
}

/** Where a box of words goes for somebody by their feet, and how far that is from their head, or null. */
export function placeWords(
	{ x, y }: Vector,
	box: Box,
	{ better, last, never, screen }: Surroundings,
): (Vector & { step: Vector }) | null {
	let from = {
		x: Math.round(x - box.width / 2),
		y: Math.round(y - HEAD - WORDS.tail - box.height),
	};
	let spots = [...(last === null ? [] : [last]), ...STEPS].map((step) => ({
		x: Math.max(screen.left + EDGE, Math.min(screen.right - EDGE - box.width, from.x + step.x)),
		y: Math.max(
			screen.top + EDGE,
			Math.min(screen.bottom - EDGE - WORDS.tail - box.height, from.y + step.y),
		),
		step,
	}));
	let free = spots.filter((spot) => !never.some((area) => touches(spot, box, area)));
	let hides = (spot: Vector) => better.filter((area) => touches(spot, box, area)).length;
	let least = Math.min(...free.map(hides));
	return free.find((spot) => hides(spot) === least) ?? null;
}
