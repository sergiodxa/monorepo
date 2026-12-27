/**
 * What shows of the requests of the town: the sign over whoever has something to ask or to hear, the name
 * over a foe somebody asked about, and what waits on a floor to be found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Room } from "~/app/services/game/types";

import { isAwake } from "~/app/services/game/foes";
import { awaitedIn, requestOfFoe } from "~/app/services/game/requests/placing";
import { signOver } from "~/app/services/game/requests/talking";
import { SIGN_DRAWINGS, thingDrawing } from "~/resources/art/asked";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import { widthOf, writeEdged } from "../lettering";

import type { Brush, Scene, Standing } from "./scene";

import { castShadow } from "./brush";
import { drawPerson } from "./places";

/** The sign from the feet of whoever it is over, and how it goes up and down, in units and turns a second. */
const SIGN = { lift: 28, sway: 1, every: 0.6 } as const;

/** The color of the name of a foe somebody asked about. */
const NAME = "#8ce0ff";

/** Where a name may go at the highest, and how far the character reads one that sleeps, in units. */
const NAMED = { edge: 10, over: 5, reads: 88 } as const;

/** Draws the signs over the people in sight, over the light so they are read at night too; below, only those the character is near. */
export function drawRequestSigns({ context }: Brush, { game, time }: Scene): void {
	if (game.building === "church") return;
	let { hero, place: where } = game;
	for (let { id, x, y } of game.people) {
		let sign = signOver(game.progress, id);
		if (sign === null || game.speech?.person === id) continue;
		if (where === "floor" && Math.hypot(x - hero.x, y - hero.y) > NAMED.reads) continue;
		let { grid, palette } = SIGN_DRAWINGS[sign];
		let sway = Math.sin((time * SIGN.every + x * 0.01) * Math.PI * 2) * SIGN.sway;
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

/** Writes the name of a foe somebody asked about over it, once it is awake or the character is near. */
export function drawWantedName(
	{ context }: Brush,
	{ game: { hero, progress } }: Scene,
	foe: Foe,
	top: number,
): void {
	let request = requestOfFoe(progress, foe);
	if (request === null) return;
	if (!isAwake(foe) && Math.hypot(foe.x - hero.x, foe.y - hero.y) > NAMED.reads) return;
	let { name } = request.goal;
	let at = {
		x: Math.round(foe.x - widthOf(name) / 2),
		y: Math.max(NAMED.edge, Math.round(top) - NAMED.over),
	};
	writeEdged(context, name, at, NAME);
}

/** Who and what the requests have waiting in a room, each to be drawn at its turn. */
export function awaitedStands(brush: Brush, scene: Scene, room: Room): Standing[] {
	let { artwork, game } = scene;
	return awaitedIn(game, room).flatMap(({ request: id, x, y }): Standing[] => {
		let goal = game.progress.requests.taken.find((one) => one.id === id)?.goal;
		if (goal === undefined || goal.kind === "foe" || goal.kind === "bring") return [];
		if (goal.kind !== "find") {
			let person = { id: goal.who, x, y, facing: "down", moving: false, walked: 0 } as const;
			return [{ y, draw: () => drawPerson(brush, artwork, person) }];
		}
		let { thing } = goal;
		let picture = artwork.dropped(`asked-${thing}`, () => thingDrawing(thing));
		if (picture === null) return [];
		let { height, width } = sizeOf(picture);
		let draw = () => {
			castShadow(brush, x, y);
			place(brush.context, picture, snap(x - width / 2), snap(y - height + 1));
		};
		return [{ y, draw }];
	});
}
