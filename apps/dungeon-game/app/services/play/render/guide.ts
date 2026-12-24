/**
 * What tells the player where to go in the town: the name of every place on a board over its door, and a
 * golden arrow over the next thing to do, which waits at the edge of the window while that is out of sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Goal } from "~/app/services/game/beginning";
import type { Game } from "~/app/services/game/engine";
import type { Fixture, Vector } from "~/app/services/game/types";
import type { Grid } from "~/resources/art/sprite";

import { GLYPHS } from "~/resources/art/pixel-font";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

/** How high over the threshold the middle of a board hangs, in units. */
const HANGS = 47;

/** How high over the threshold of the dungeon its board hangs, on the stone of the arch. */
const HANGS_AT_DUNGEON = 58;

/** The highest place in the window for the middle of a board, right under the status, in units. */
const BOARD_TOP = 41;

/** The lowest a board goes over its threshold, in units. */
const DOOR = 24;

/** The colors of a board: its edge, its wood, the light on it and its letters, and the ones of home. */
const BOARD = { edge: "#241410", wood: "#7a4c2c", lit: "#a87040", ink: "#fff0d0", own: "#ffd35a" };

/** The arrow, pointing down. */
const ARROW: Grid = [
	"..ooooo..",
	"..oyyyo..",
	"..oyyyo..",
	"oooyyyooo",
	"oyyyyyyyo",
	".oyyyyyo.",
	"..owyyo..",
	"...oyo...",
	"....o....",
];

/** The colors of the arrow. */
const ARROW_PAINT: Readonly<Record<string, string>> = { o: "#241410", y: "#ffd35a", w: "#fff6cc" };

/** How far from the edges of the window the arrow waits, clear of the status at the top, in units. */
const EDGE = { side: 14, top: 60, bottom: 40 } as const;

/** How high over the feet of each thing the arrow points at it, in units. */
const OVER: Readonly<Partial<Record<Fixture["kind"], number>>> = {
	door: 60,
	dungeon: 88,
	altar: 66,
	statue: 40,
	counter: 44,
};

/** How wide a text is in the letters of the game, in units. */
function widthOf(text: string): number {
	return Array.from(text).reduce(
		(sum, letter) => sum + (GLYPHS[letter]?.rows[0]!.length ?? 3) + 1,
		-1,
	);
}

/** Writes a text from its left end, on a baseline. */
function write(context: CanvasRenderingContext2D, text: string, x: number, baseline: number): void {
	let left = x;
	for (let letter of text) {
		let glyph = GLYPHS[letter];
		for (let [row, keys] of (glyph?.rows ?? []).entries()) {
			for (let [column, key] of Array.from(keys).entries()) {
				if (key === "#") context.fillRect(left + column, baseline - glyph!.top + row, 1, 1);
			}
		}
		left += (glyph?.rows[0]!.length ?? 3) + 1;
	}
}

/** Draws the board of a place around the middle of its text. */
function drawBoard(
	context: CanvasRenderingContext2D,
	name: string,
	at: Vector,
	isOwn: boolean,
): void {
	let width = widthOf(name) + 8;
	let left = snap(at.x) - Math.floor(width / 2);
	let top = snap(at.y) - 7;
	context.fillStyle = BOARD.edge;
	context.fillRect(left + 1, top, width - 2, 14);
	context.fillRect(left, top + 1, width, 12);
	context.fillStyle = BOARD.wood;
	context.fillRect(left + 1, top + 1, width - 2, 12);
	context.fillStyle = BOARD.lit;
	context.fillRect(left + 1, top + 1, width - 2, 1);
	context.fillStyle = isOwn ? BOARD.own : BOARD.ink;
	write(context, name, left + 4, top + 11);
}

/**
 * Draws the boards of the town, over its light so they can be read at night. One that would go under the
 * status hangs lower, down to its door, so whoever stands in front of a building can read its name.
 */
export function drawBoards({ context }: Brush, { game, names }: Scene, origin: Vector): void {
	if (game.place !== "town") return;
	for (let { building, kind, x, y } of game.room.fixtures) {
		let id = kind === "dungeon" ? "dungeon" : building;
		let name = id === undefined ? undefined : names[id];
		if (name === undefined) continue;
		let hangs = kind === "dungeon" ? HANGS_AT_DUNGEON : HANGS;
		let height = Math.min(y - DOOR, Math.max(y - hangs, BOARD_TOP - origin.y));
		drawBoard(context, name, { x, y: height }, id === "home");
	}
}

/** The things in this place that lead to what the player is pointed at. */
export function targetsOf(
	{ building, place, room }: Pick<Game, "building" | "place" | "room">,
	goal: Goal,
): Fixture[] {
	let of = (kind: Fixture["kind"]) => room.fixtures.filter((fixture) => fixture.kind === kind);
	if (goal === "god" && building === "church") return of("altar");
	if (place === "town") {
		if (goal === "dungeon") return of("dungeon");
		return of("door").filter((door) => door.building === (goal === "god" ? "church" : goal));
	}
	if (goal === "home" && place === "home") return of("statue");
	if (goal === "guild" && building === "guild") return of("counter");
	return of("door");
}

/**
 * Draws the arrow over what comes next. One out of sight gets its arrow at the edge of the window, turned
 * towards it; of several, only the ones in sight are marked.
 */
export function drawGuide({ context, size }: Brush, { game, time }: Scene, origin: Vector): void {
	let { goal } = game;
	if (goal === null) return;
	let bob = snap(Math.abs(Math.sin(time * 3.4)) * 4);
	let targets = targetsOf(game, goal);
	for (let { kind, x, y } of targets) {
		let at = { x: origin.x + x, y: origin.y + y - (OVER[kind] ?? 40) };
		let held = {
			x: Math.min(size.visible - EDGE.side, Math.max(EDGE.side, at.x)),
			y: Math.min(size.height - EDGE.bottom, Math.max(EDGE.top, at.y)),
		};
		let away = { x: origin.x + x - held.x, y: origin.y + y - held.y };
		let isAway = held.x !== at.x || held.y !== at.y;
		if (isAway && targets.length > 1) continue;
		let turn = isAway
			? Math.round(Math.atan2(away.y, away.x) / (Math.PI / 4)) * (Math.PI / 4)
			: Math.PI / 2;
		drawArrow(context, held, turn, bob);
	}
}

/** Draws the arrow with its tip near a point, turned to an angle, moving along it. */
function drawArrow(context: CanvasRenderingContext2D, at: Vector, turn: number, bob: number): void {
	context.save();
	context.translate(snap(at.x), snap(at.y));
	context.rotate(turn - Math.PI / 2);
	for (let [row, keys] of ARROW.entries()) {
		for (let [column, key] of Array.from(keys).entries()) {
			let paint = ARROW_PAINT[key];
			if (paint === undefined) continue;
			context.fillStyle = paint;
			context.fillRect(column - 4.5, row - 9 - bob, 1, 1);
		}
	}
	context.restore();
}
