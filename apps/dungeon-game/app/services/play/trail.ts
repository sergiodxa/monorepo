/**
 * The trail of the prey through a room: prints from the door it came in by to the one it left by,
 * around whatever stands between, so following them always leads to where it hides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Track } from "~/app/services/game/growth/missions";
import type { Room, Side, Vector } from "~/app/services/game/types";

import { doorAt, isSolid, OPPOSITE, sizeOf, stepOutOfRock, TILE } from "~/app/services/game/floor";
import { wayTo } from "~/app/services/game/movement";

/** One print, with the way the paw points. */
export interface Print extends Vector {
	toward: Vector;
}

/** How far inside a room from the opening of each door its prints reach, in pixels. */
const INSIDE: Readonly<Record<Side, Vector>> = {
	up: { x: 0, y: 16 },
	down: { x: 0, y: -10 },
	left: { x: 14, y: 4 },
	right: { x: -14, y: 4 },
};

/** Where the prints reach a door, just inside its room. */
function doorOf(room: Room, side: Side): Vector {
	let { x, y } = doorAt(room, side);
	return { x: x + INSIDE[side].x, y: y + INSIDE[side].y };
}

/** The space between two prints and between both feet, and how far one step of the way goes, in pixels. */
const GAIT = { stride: 12, width: 3, step: 2 } as const;

/** The longest way across a room, in steps. */
const LONGEST = 400;

/** How far into the room where the prey hides its prints go, in pixels. */
const LAST_PRINTS = 48;

/** The prints from one place to another, walking around what is solid, with both feet together where a corner is close. */
function printsBetween(room: Room, from: Vector, to: Vector): Print[] {
	let prints: Print[] = [];
	let { x, y } = from;
	let walked = 0;
	for (let count = 0; count < LONGEST && Math.hypot(to.x - x, to.y - y) > GAIT.step; count++) {
		let toward = wayTo(room, { x, y }, to);
		if (walked % GAIT.stride < GAIT.step) {
			let foot = prints.length % 2 === 0 ? GAIT.width : -GAIT.width;
			let print = { x: x - toward.y * foot, y: y + toward.x * foot };
			prints.push({ ...(isSolid(room, print.x, print.y) ? { x, y } : print), toward });
		}
		x += toward.x * GAIT.step;
		y += toward.y * GAIT.step;
		walked += GAIT.step;
	}
	return prints;
}

/**
 * The prints in a room of the floor, in the order the prey left them; none away from its way. Where it hides they go
 * towards the middle, or the floor closest to it when there is rock there.
 */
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
	let entrance = before !== undefined && isNext ? doorOf(room, OPPOSITE[before.leads]) : null;
	if (here !== undefined) {
		let arrival = entrance === null ? [] : printsBetween(room, entrance, here);
		return [...arrival, ...printsBetween(room, here, doorOf(room, here.leads))];
	}
	if (entrance === null) return [];
	let { columns, rows } = sizeOf(room);
	let middle = stepOutOfRock(room, { x: (columns * TILE) / 2, y: (rows * TILE) / 2 + TILE });
	return printsBetween(room, entrance, middle).slice(0, LAST_PRINTS / GAIT.stride);
}
