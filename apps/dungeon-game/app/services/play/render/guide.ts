/**
 * What tells the player where to go in the town: the name of every place on a board over its door, and a
 * golden arrow over the next thing to do, which waits at the edge of the window while that is out of sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Goal } from "~/app/services/game/beginning";
import type { Game } from "~/app/services/game/engine";
import type { BuildingId, Fixture, Room, Side, Vector } from "~/app/services/game/types";
import type { Grid } from "~/resources/art/sprite";

import { STEPS, TILE } from "~/app/services/game/floor";
import { openingOf, sideTowards } from "~/app/services/game/homes";
import { placeIn, placesOpened } from "~/app/services/game/neighborhood/places";
import { GATE } from "~/app/services/game/ranch-map";
import { snap } from "~/resources/art/sprite";

import { widthOf, write } from "../lettering";

import type { Brush, Scene } from "./scene";

/** How high over the threshold the middle of a board hangs, in units. */
const HANGS = 47;

/** How high over the threshold of the dungeon its board hangs, on the stone of the arch. */
const HANGS_AT_DUNGEON = 58;

/** How high over its threshold the board of the kitchen hangs, over the plates on the wall of that house. */
const HANGS_AT_KITCHEN = 65;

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
	statue: 40,
	counter: 44,
};

/** How high over the gate of the ranch its board hangs, in units. */
const OVER_GATE = 26;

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
	let opened = placesOpened(game.progress);
	for (let { building, kind, x, y } of game.room.fixtures) {
		let id = kind === "dungeon" ? "dungeon" : building;
		let name = id === undefined ? undefined : names[id];
		let shop = placeIn(building);
		if (shop !== null && !opened.includes(shop)) continue;
		if (name === undefined) continue;
		let hangs = HANGS;
		if (kind === "dungeon") hangs = HANGS_AT_DUNGEON;
		if (shop === "kitchen") hangs = HANGS_AT_KITCHEN;
		let height = Math.min(y - DOOR, Math.max(y - hangs, BOARD_TOP - origin.y));
		drawBoard(context, name, { x, y: height }, id === "home");
	}
	if (game.room.isRanch !== true || names["ranch"] === undefined) return;
	let at = { x: (GATE.column + GATE.columns / 2) * TILE, y: GATE.row * TILE - OVER_GATE };
	drawBoard(context, names["ranch"], { x: at.x, y: Math.max(at.y, BOARD_TOP - origin.y) }, false);
}

/** Something the arrow points at: a thing to use, or an opening on the way to it. */
export type Target = Vector & {
	kind: Fixture["kind"] | "opening";
	building?: BuildingId;
	side?: Side;
};

/** The things in a room that lead to what the player is pointed at. */
function leadsIn(
	{ building, place }: Pick<Game, "building" | "place">,
	{ fixtures }: Room,
	goal: Goal,
): Target[] {
	let of = (kind: Fixture["kind"]) => fixtures.filter((fixture) => fixture.kind === kind);
	if (place === "town") {
		if (goal === "dungeon") return of("dungeon");
		return of("door").filter((door) => door.building === goal);
	}
	if (goal === "home" && place === "home") return of("statue");
	if (goal === "guild" && building === "guild") return of("counter");
	return of("door");
}

/**
 * What leads to what the player is pointed at from where they are. When it is in another room of the
 * home, it is the opening to go through next.
 */
export function targetsOf(
	game: Pick<Game, "building" | "place" | "room" | "rooms">,
	goal: Goal,
): Target[] {
	let { room, rooms } = game;
	let here = leadsIn(game, room, goal);
	if (here.length > 0) return here;
	let there = rooms.findIndex((one) => leadsIn(game, one, goal).length > 0);
	let side = there < 0 ? null : sideTowards(rooms, rooms.indexOf(room), there);
	return side === null ? [] : [{ kind: "opening", side, ...openingOf(room, side) }];
}

/** How far from an opening the arrow waits inside the room, and how high over its floor, in units. */
const BEFORE = { x: 22, y: 26 } as const;

/** The room the body of the character takes over their feet and to each side, and where an arrow clears it. */
const BODY = { above: 30, aside: 12, clear: 20 } as const;

/** Where the arrow goes when its place is over the character: under their feet, so it never hides them. */
export function clearOf(hero: Vector, at: Vector): Vector {
	let isOver =
		Math.abs(at.x - hero.x) < BODY.aside &&
		at.y > hero.y - BODY.above &&
		at.y < hero.y + BODY.clear;
	return isOver ? { x: at.x, y: hero.y + BODY.clear } : at;
}

/** Where the arrow goes for a target, over it or, for an opening, before it, and the angle it points at. */
function markOf({ kind, side, x, y }: Target): Vector & { turn: number } {
	if (kind !== "opening" || side === undefined) {
		return { x, y: y - (OVER[kind as Fixture["kind"]] ?? 40), turn: Math.PI / 2 };
	}
	let step = STEPS[side];
	return {
		x: x - step.x * BEFORE.x,
		y: y - step.y * BEFORE.y,
		turn: Math.atan2(step.y, step.x),
	};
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
	for (let target of targets) {
		let { x, y } = target;
		let mark = markOf(target);
		let at = { x: origin.x + mark.x, y: origin.y + mark.y };
		let held = {
			x: Math.min(size.visible - EDGE.side, Math.max(EDGE.side, at.x)),
			y: Math.min(size.height - EDGE.bottom, Math.max(EDGE.top, at.y)),
		};
		let away = { x: origin.x + x - held.x, y: origin.y + y - held.y };
		let isAway = held.x !== at.x || held.y !== at.y;
		if (isAway && targets.length > 1) continue;
		let turn = isAway
			? Math.round(Math.atan2(away.y, away.x) / (Math.PI / 4)) * (Math.PI / 4)
			: mark.turn;
		let hero = { x: origin.x + game.hero.x, y: origin.y + game.hero.y };
		let isBelow = origin.y + y > hero.y;
		drawArrow(context, isBelow ? clearOf(hero, held) : held, turn, bob);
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
