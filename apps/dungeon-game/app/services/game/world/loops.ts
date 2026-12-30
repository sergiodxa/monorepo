/**
 * Opens some more doors between rooms of a floor that already stand side by side, so a branch comes back by another
 * way. The rooms, their numbers and their places stay as they were, and the stairs down as far as they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Room, Side, Vector } from "../types";

import { LOOPS } from "./balance";
import { OPPOSITE, SIDES, STEPS } from "./geometry";

/** A room by its place on the grid of its floor, the rooms its doors lead to and its steps from the entrance. */
export interface Linked extends Vector {
	doors: Room["doors"];
	depth: number;
}

/** Two rooms side by side with a wall between them, by their numbers, and the side of the first one it is on. */
interface Wall {
	from: number;
	side: Side;
	to: number;
}

/** The rooms reached from the entrance, each with how many doors away it is, going through none of some. */
function distancesIn(
	rooms: ReadonlyArray<Pick<Room, "doors">>,
	without?: number,
): Map<number, number> {
	let far = new Map([[0, 0]]);
	for (let [id, steps] of far) {
		for (let next of Object.values(rooms[id]!.doors)) {
			if (next !== without && !far.has(next)) far.set(next, steps + 1);
		}
	}
	return far;
}

/** The walls a door could open in: between two rooms with none, neither of them one that keeps a single way in. */
function wallsBetween(plots: ReadonlyArray<Linked>, kept: ReadonlySet<number>): Wall[] {
	return plots.flatMap((plot, from) =>
		(["right", "down"] as const).flatMap((side): Wall[] => {
			let at = { x: plot.x + STEPS[side].x, y: plot.y + STEPS[side].y };
			let to = plots.findIndex(({ x, y }) => x === at.x && y === at.y);
			if (to < 0 || kept.has(from) || kept.has(to) || plot.doors[side] !== undefined) return [];
			return [{ from, side, to }];
		}),
	);
}

/** Whether a room has a single way in. */
function isDeadEnd({ doors }: Linked): boolean {
	return Object.keys(doors).length === 1;
}

/**
 * Opens doors in a floor whose rooms are a tree, those of its dead ends first. The entrance keeps the doors it had, so
 * whoever comes in meets the small groups first, and so do the `kept` rooms. A door that would bring the stairs of
 * `end` any closer stays shut.
 */
export function openLoops(
	plots: ReadonlyArray<Linked>,
	{ end, kept, random }: { end: number; kept: ReadonlyArray<number>; random: SeededRandom },
): void {
	let left = Math.round(plots.length / LOOPS.every);
	let far = distancesIn(plots).get(end);
	let walls = random.shuffle(wallsBetween(plots, new Set([0, ...kept])));
	while (left > 0 && walls.length > 0) {
		let first = walls.findIndex(({ from, to }) => isDeadEnd(plots[from]!) || isDeadEnd(plots[to]!));
		let [wall] = walls.splice(Math.max(0, first), 1);
		let { from, side, to } = wall!;
		let [one, other] = [plots[from]!, plots[to]!];
		let before = [one.doors, other.doors] as const;
		one.doors = { ...one.doors, [side]: to };
		other.doors = { ...other.doors, [OPPOSITE[side]]: from };
		if (distancesIn(plots).get(end) === far) left--;
		else [one.doors, other.doors] = before;
	}
}

/** Whether some way from the entrance to a room leaves another one aside. */
export function canAvoid(
	rooms: ReadonlyArray<Pick<Room, "doors">>,
	{ end, room }: { end: number; room: number },
): boolean {
	return distancesIn(rooms, room).has(end);
}

/** How many doors of a floor are more than the ones it takes to reach every room, which is how many loops it has. */
export function loopsIn(rooms: ReadonlyArray<Pick<Room, "doors">>): number {
	let doors = rooms.reduce(
		(sum, room) => sum + SIDES.filter((side) => room.doors[side] !== undefined).length,
		0,
	);
	return doors / 2 - (rooms.length - 1);
}
