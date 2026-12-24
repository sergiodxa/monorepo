/**
 * The trail of the prey through a room: prints from the door it came in by to the one it left by,
 * around whatever stands between, so following them always leads to where it hides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Track } from "~/app/services/game/growth/missions";
import type { Room, Side, Vector } from "~/app/services/game/types";

import { OPPOSITE, SCREEN, TILE } from "~/app/services/game/floor";
import { wayTo } from "~/app/services/game/movement";

/** One print, with the way the paw points. */
export interface Print extends Vector {
	toward: Vector;
}

/** Where the prints reach each door, just inside the room. */
const DOORS: Readonly<Record<Side, Vector>> = {
	up: { x: SCREEN.width / 2, y: 3 * TILE + 8 },
	down: { x: SCREEN.width / 2, y: SCREEN.height - TILE - 2 },
	left: { x: TILE + 6, y: 7 * TILE + 4 },
	right: { x: SCREEN.width - TILE - 6, y: 7 * TILE + 4 },
};

/** The space between two prints and between both feet, and how far one step of the way goes, in pixels. */
const GAIT = { stride: 12, width: 3, step: 2 } as const;

/** The longest way across a room, in steps. */
const LONGEST = 400;

/** How far into the room where the prey hides its prints go, in pixels. */
const LAST_PRINTS = 48;

/** The prints from one place to another, walking around what is solid. */
function printsBetween(room: Room, from: Vector, to: Vector): Print[] {
	let prints: Print[] = [];
	let { x, y } = from;
	let walked = 0;
	for (let count = 0; count < LONGEST && Math.hypot(to.x - x, to.y - y) > GAIT.step; count++) {
		let toward = wayTo(room, { x, y }, to);
		if (walked % GAIT.stride < GAIT.step) {
			let foot = prints.length % 2 === 0 ? GAIT.width : -GAIT.width;
			prints.push({ x: x - toward.y * foot, y: y + toward.x * foot, toward });
		}
		x += toward.x * GAIT.step;
		y += toward.y * GAIT.step;
		walked += GAIT.step;
	}
	return prints;
}

/** The prints in a room of the floor, in the order the prey left them; none away from its way. */
export function trailIn(
	rooms: ReadonlyArray<Room>,
	tracks: ReadonlyArray<Track>,
	id: number,
): Print[] {
	let room = rooms[id];
	if (room === undefined) return [];
	let at = tracks.findIndex((track) => track.room === id);
	let here = tracks[at];
	let before = here === undefined ? tracks.at(-1) : tracks[at - 1];
	let isNext = before !== undefined && rooms[before.room]?.doors[before.leads] === id;
	let entrance = before !== undefined && isNext ? DOORS[OPPOSITE[before.leads]] : null;
	if (here !== undefined) {
		let arrival = entrance === null ? [] : printsBetween(room, entrance, here);
		return [...arrival, ...printsBetween(room, here, DOORS[here.leads])];
	}
	if (entrance === null) return [];
	let middle = { x: SCREEN.width / 2, y: SCREEN.height / 2 + TILE };
	return printsBetween(room, entrance, middle).slice(0, LAST_PRINTS / GAIT.stride);
}
