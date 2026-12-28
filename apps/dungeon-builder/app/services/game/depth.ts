/**
 * The floors: where each one lies in the grid, where its stairs and its core go, what going deeper costs and
 * what it gives. A floor is worth something from the moment the way through it is dug.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { State } from "./state";
import type { Floor } from "./types";

import { CORE, DEEPER, EXPLORE, FLOOR } from "./balance";
import { STEPS_PER_SECOND } from "./types";

/** Rows from the top of a floor to the top of the next. */
const STRIDE = FLOOR.size + DEEPER.gap;

/** The rows a dungeon of some floors takes; there is no gap after the last. */
export function rowsFor(floors: number): number {
	return floors * STRIDE - DEEPER.gap;
}

/** The floor a tile is on, counting from zero. */
export function floorOfTile(tile: number): number {
	return Math.floor(tile / (FLOOR.size * STRIDE));
}

/** Whether two tiles are on the same floor. What is close by the stairs may still be on another. */
export function isSameFloor(one: number, other: number): boolean {
	return floorOfTile(one) === floorOfTile(other);
}

/** A floor of a dungeon as it is before anybody digs in it. People cross each one the other way round. */
export function layOut(index: number): Floor {
	let top = index * STRIDE;
	let { arrival, exit } =
		index === 0
			? { arrival: FLOOR.entrance, exit: FLOOR.core }
			: DEEPER.ends[index % 2 === 0 ? "even" : "odd"];
	return {
		top,
		size: FLOOR.size,
		arrival: { x: arrival.x, y: top + arrival.y },
		exit: { x: exit.x, y: top + exit.y },
		joined: false,
	};
}

/** The tile a place of a floor is in. */
function tileAt({ x, y }: { x: number; y: number }): number {
	return y * FLOOR.size + x;
}

/** The pairs of tiles the stairs join: the way down of each floor and where it comes out. */
export function stairsOf(floors: readonly Floor[]): Array<readonly [number, number]> {
	return floors.slice(1).map((floor, index) => {
		let above = floors[index] ?? floor;
		return [tileAt(above.exit), tileAt(floor.arrival)] as const;
	});
}

/** Whether a tile is the entrance, a side of some stairs or the core, which stay clear for people to pass. */
export function isEnd(state: State, tile: number): boolean {
	return state.world.floors.some(
		(floor) => tile === tileAt(floor.arrival) || tile === tileAt(floor.exit),
	);
}

/** How many floors below the first are joined, which is how deep the dungeon gives from. */
export function depthOf(state: State): number {
	let { floors } = state.world;
	return Math.max(0, floors.filter((floor) => floor.joined).length - 1);
}

/** The deepest place people can walk to: the core, or the stairs above a floor nobody has joined yet. */
export function bottomOf(state: State): number {
	let { floors } = state.world;
	let last = floors.at(-1);
	let above = floors.at(-2);
	return above && !last?.joined ? tileAt(above.exit) : state.core;
}

/** The éter the next floor costs. It grows less than what the core holds, so it can always be paid. */
export function depthCost(state: State): number {
	return DEEPER.cost + DEEPER.costEach * (state.world.floors.length - 1);
}

/** Steps between two gifts of the spring. */
export function springEvery(state: State): number {
	return Math.round((CORE.spring * STEPS_PER_SECOND) / (1 + DEEPER.spring * depthOf(state)));
}

/** How many times its usual éter an ánima is worth, by where its owner died. */
export function worthAt(state: State, tile: number): number {
	return 1 + DEEPER.anima * Math.min(floorOfTile(tile), depthOf(state));
}

/** Whether an adventurer is draining the core or close enough to have seen it. */
export function isCoreInDanger(state: State): boolean {
	let around = state.paths.to(state.core);
	return state.world.adventurers.some((visitor) => {
		let steps = around[Math.floor(visitor.y) * FLOOR.size + Math.floor(visitor.x)] ?? -1;
		return steps !== -1 && steps <= EXPLORE.core;
	});
}

/** Turns the core into stairs down and puts it at the far side of a new floor of rock. */
export function deepen(state: State): void {
	let { world } = state;
	let index = world.floors.length;
	let floor = layOut(index);
	world.floors.push(floor);
	world.height = rowsFor(world.floors.length);
	while (world.tiles.length < world.height * world.width)
		world.tiles.push({ ground: "rock", piece: null });
	for (let place of [floor.arrival, floor.exit]) {
		let tile = world.tiles[tileAt(place)];
		if (tile) tile.ground = "floor";
	}
	world.core = { ...floor.exit };
	state.core = tileAt(floor.exit);
	state.paths.grow(stairsOf(world.floors));
	for (let band of world.groups) {
		let seen = new Uint8Array(world.tiles.length);
		seen.set(band.seen);
		band.seen = seen;
	}
	for (let anima of world.animas) anima.waiting = false;
	state.events.push({ type: "deepened", floor: index });
}

/** Marks the floors whose way has just been dug, which start to give from now on. */
export function joinFloors(state: State): void {
	let { world, paths } = state;
	for (let [index, floor] of world.floors.entries()) {
		if (floor.joined) continue;
		if (!Number.isFinite(paths.between(tileAt(floor.arrival), tileAt(floor.exit)))) continue;
		floor.joined = true;
		if (index === 0) {
			world.open = true;
			state.events.push({ type: "opened" });
			continue;
		}
		world.capacity += DEEPER.capacity;
		state.events.push({ type: "joined", floor: index });
	}
}
