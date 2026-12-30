/**
 * What shows of the requests of the town: the sign over whoever has something to ask or to hear, the name
 * over a foe somebody asked about, and what waits on a floor to be found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room, Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { isAwake } from "~/app/services/game/foes";
import { fallWordOf } from "~/app/services/game/neighborhood/falls";
import { keepsakesIn, keepsakeSign } from "~/app/services/game/neighborhood/keepsakes";
import { hasNews } from "~/app/services/game/notices";
import { awaitedIn, requestOfFoe } from "~/app/services/game/requests/placing";
import { signOver } from "~/app/services/game/requests/talking";
import { SIGN_DRAWINGS, thingDrawing } from "~/resources/art/asked";
import { keepsakeDrawing } from "~/resources/art/keepsakes";
import { LOOT_ICONS } from "~/resources/art/loot-icons";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import type { Area } from "../bubbles";
import type { Titled } from "../rivals";

import { GATHER_TIME } from "../effects";
import { widthOf, writeEdged } from "../lettering";

import type { Brush, Scene, Standing } from "./scene";
import type { Naming } from "./titles";

import { castShadow } from "./brush";
import { drawPerson } from "./places";
import { middleOf, TITLED, titleNow, writeTitle } from "./titles";

/** The sign from the feet of whoever it is over, and how it goes up and down, in units and turns a second. */
const SIGN = { lift: 28, sway: 1, every: 0.6 } as const;

/** How much higher than a person the board in the street is, which its sign clears. */
const BOARD_RISE = 4;

/** A sign and the feet of what it is over. */
type Signed = Vector & { sign: keyof typeof SIGN_DRAWINGS };

/** The color of the name of a foe somebody asked about. */
const NAME = "#8ce0ff";

/** Where a name may go at the highest, and how far the character reads one that sleeps, and how tall its letters are, in units. */
const NAMED = { edge: 10, over: 5, reads: 88, letters: 10 } as const;

/** The people with a sign over them in sight and which one it is; below, only those the character is near. */
function signed({ game }: Pick<Scene, "game">): Signed[] {
	if (game.building === "church") return [];
	let { hero, place: where } = game;
	return game.people.flatMap(({ id, x, y }) => {
		let word = where === "floor" ? null : fallWordOf(game.progress, id);
		let sign: Signed["sign"] | null =
			signOver(game.progress, id) ??
			keepsakeSign(game.progress, id) ??
			(word === null ? null : "word");
		if (sign === null || game.speech?.person === id) return [];
		if (where === "floor" && Math.hypot(x - hero.x, y - hero.y) > NAMED.reads) return [];
		return [{ sign, x, y }];
	});
}

/** The sign over the board of notices while it says something new, by the foot of the board, or nothing. */
function newsSign({ game }: Pick<Scene, "game">): Signed[] {
	let boards = game.room.fixtures.filter(({ kind }) => kind === "street-board");
	if (boards.length === 0 || !hasNews(game.seed, game.progress)) return [];
	return boards.map(({ x, y }) => ({ sign: "asks", x, y: y - BOARD_RISE }));
}

/** Every sign in sight, over people and over the board. */
function signsIn(scene: Pick<Scene, "game">): Signed[] {
	return [...signed(scene), ...newsSign(scene)];
}

/** The room the signs over the people take in a place, which words leave in sight. */
export function signAreas(scene: Pick<Scene, "game">): Area[] {
	return signsIn(scene).map(({ sign, x, y }) => {
		let { grid } = SIGN_DRAWINGS[sign];
		let half = grid[0]!.length / 2;
		let bottom = y - SIGN.lift + SIGN.sway;
		return { left: x - half, top: bottom - grid.length - SIGN.sway * 2, right: x + half, bottom };
	});
}

/** Draws the signs over the people, over the light so they are read at night too. */
export function drawRequestSigns({ context }: Brush, scene: Scene): void {
	for (let { sign, x, y } of signsIn(scene)) {
		let { grid, palette } = SIGN_DRAWINGS[sign];
		let sway = Math.sin((scene.time * SIGN.every + x * 0.01) * Math.PI * 2) * SIGN.sway;
		let left = snap(x - grid[0]!.length / 2);
		let top = snap(y - SIGN.lift - grid.length + sway);
		for (let [row, keys] of grid.entries()) {
			for (let [column, key] of Array.from(keys).entries()) {
				if (key === ".") continue;
				context.fillStyle = palette[key as keyof typeof palette];
				context.fillRect(left + column, top + row, 1, 1);
			}
		}
	}
}

/** What a veteran or a foe somebody asked about is called, or null for any other. */
function namedIn({ progress }: Naming["game"], foe: Foe): Titled | null {
	if (foe.veteran !== undefined) return foe.veteran;
	let request = requestOfFoe(progress, foe);
	return request === null ? null : { ...request.goal, floor: request.floor };
}

/** The name of a veteran or a foe somebody asked about and where it goes, once it is awake or the character is near, or null. */
function wantedName(
	scene: Naming,
	{ size }: Pick<Brush, "size">,
	foe: Foe,
	top: number,
): (Vector & { name: string; title: string | null; middle: number; half: number }) | null {
	let { game } = scene;
	let { hero } = game;
	let named = namedIn(game, foe);
	if (named === null) return null;
	if (!isAwake(foe) && Math.hypot(foe.x - hero.x, foe.y - hero.y) > NAMED.reads) return null;
	let { name } = named;
	let title = titleNow(scene, foe, named);
	let wide = Math.max(widthOf(name), title === null ? 0 : widthOf(title));
	let middle = middleOf(size, game, foe.x, wide);
	let over = NAMED.over + (title === null ? 0 : TITLED.row);
	return {
		name,
		title,
		middle,
		half: wide / 2,
		x: Math.round(middle - widthOf(name) / 2),
		y: Math.max(NAMED.edge, Math.round(top) - over),
	};
}

/** The room that name and its title take, or null. */
export function wantedArea(
	scene: Naming,
	brush: Pick<Brush, "size">,
	foe: Foe,
	top: number,
): Area | null {
	let at = wantedName(scene, brush, foe, top);
	if (at === null) return null;
	return {
		left: at.middle - at.half,
		top: at.y - NAMED.letters,
		right: at.middle + at.half,
		bottom: at.y + (at.title === null ? 0 : TITLED.row) + 3,
	};
}

/** Writes the name of a veteran or a foe somebody asked about over it, with its title as they meet. */
export function drawWantedName(brush: Brush, scene: Scene, foe: Foe, top: number): void {
	let at = wantedName(scene, brush, foe, top);
	if (at === null) return;
	if (at.title !== null) writeTitle(brush, at.title, at.middle, at.y + TITLED.row);
	writeEdged(brush.context, at.name, at, NAME);
}

/** Something small on the floor, over its shadow. */
function lying(brush: Brush, picture: Picture, { x, y }: Vector): Standing {
	let { height, width } = sizeOf(picture);
	let draw = () => {
		castShadow(brush, x, y);
		place(brush.context, picture, snap(x - width / 2), snap(y - height + 1));
	};
	return { y, draw };
}

/** The one a neighbor collects that waits in a room, to be drawn at its turn. */
export function keepsakeStands(brush: Brush, { artwork, game }: Scene, room: Room): Standing[] {
	let { hunt } = game.progress.neighborhood;
	if (hunt === null) return [];
	let { found, set } = hunt;
	return keepsakesIn(game, room).flatMap((at) => {
		let picture = artwork.dropped(`keepsake-${set}-${found}`, () => keepsakeDrawing(set, found));
		return picture === null ? [] : [lying(brush, picture, at)];
	});
}

/** How high what a foe left for somebody jumps, in units, and the share of its way it spends falling before it goes to the character. */
const GATHERED = { jump: 16, falls: 0.45 } as const;

/** Draws what foes left for whoever asked: it jumps out, and then goes to the character by itself. */
export function drawGathered(brush: Brush, { artwork, effects, game }: Scene): void {
	let { hero } = game;
	for (let { part, time, x, y } of effects.gathered) {
		let picture = artwork.dropped(`gathered-${part}`, () => LOOT_ICONS[part]);
		if (picture === null) continue;
		let share = time / GATHER_TIME;
		let falling = Math.min(1, share / GATHERED.falls);
		let going = Math.max(0, (share - GATHERED.falls) / (1 - GATHERED.falls)) ** 2;
		let { height, width } = sizeOf(picture);
		let lift = Math.sin(falling * Math.PI) * GATHERED.jump + going * 8;
		let at = { x: x + (hero.x - x) * going, y: y + (hero.y - y) * going - lift };
		place(brush.context, picture, snap(at.x - width / 2), snap(at.y - height + 1));
	}
}

/** Who and what the requests have waiting in a room, each to be drawn at its turn. */
export function awaitedStands(brush: Brush, scene: Scene, room: Room): Standing[] {
	let { artwork, game } = scene;
	return awaitedIn(game, room).flatMap(({ request: id, x, y }): Standing[] => {
		let goal = game.progress.requests.taken.find((one) => one.id === id)?.goal;
		if (goal === undefined || !("thing" in goal || goal.kind === "meet")) return [];
		if (goal.kind !== "find") {
			let person = { id: goal.who, x, y, facing: "down", moving: false, walked: 0 } as const;
			return [{ y, draw: () => drawPerson(brush, artwork, person) }];
		}
		let { thing } = goal;
		let picture = artwork.dropped(`asked-${thing}`, () => thingDrawing(thing));
		if (picture === null) return [];
		return [lying(brush, picture, { x, y })];
	});
}
