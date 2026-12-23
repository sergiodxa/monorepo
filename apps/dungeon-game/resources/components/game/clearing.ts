/**
 * Which corner at the bottom of the window is free of everything that moves, so a line of text there
 * never covers the character, a foe, an arrow or a neighbor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Vector } from "~/app/services/game/types";

import { SCREEN, sizeOf, TILE } from "~/app/services/game/floor";

import { follow } from "./view";

/** A side of the bottom of the window. */
export type Corner = "left" | "right";

/** The window and the line of text in it, in units of the game. */
export interface Strip {
	/** The size of the window. */
	window: { width: number; height: number };
	/** The size of the line of text, up from the bottom edge and in from the side. */
	line: { width: number; height: number };
	/** What the text leaves free at each side, for the thumbs on a touch screen. */
	margin?: { left: number; right: number };
	/** How far down the window the character's feet are, from 0 to 1. */
	depth: number;
}

/** The room anybody takes around their feet, with some air so nobody touches the text. */
const BODY = { side: 14, above: 38, below: 6 } as const;

/** Where everything that moves is in the window. */
function moversOf(game: Game, { depth, window: view }: Strip): Vector[] {
	let { arrows, hero, people, place, room } = game;
	let left =
		place === "town"
			? follow(hero.x, view.width, sizeOf(room).columns * TILE)
			: Math.floor((view.width - SCREEN.width) / 2);
	let top = depth * view.height - hero.y;
	return [hero, ...room.foes, ...people, ...arrows].map(({ x, y }) => ({
		x: left + x,
		y: top + y,
	}));
}

/** The corner for the text, which stays where it was while it can; null while neither is free. */
export function clearCorner(game: Game, strip: Strip, before: Corner): Corner | null {
	let { line, margin = { left: 0, right: 0 }, window: view } = strip;
	let low = moversOf(game, strip).filter(
		({ y }) => y + BODY.below > view.height - line.height && y - BODY.above < view.height,
	);
	let isClear = (from: number) =>
		low.every(({ x }) => x + BODY.side < from || x - BODY.side > from + line.width);
	let isFree = {
		left: isClear(margin.left),
		right: isClear(view.width - margin.right - line.width),
	};
	if (isFree[before]) return before;
	let other: Corner = before === "left" ? "right" : "left";
	return isFree[other] ? other : null;
}
