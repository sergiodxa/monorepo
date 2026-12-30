/**
 * The map tells only what the player already found, and fits its screen on the largest floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { TakenRequest } from "~/app/services/game/requests/state";
import type { Fixture, Room } from "~/app/services/game/types";

import { createFoe } from "~/app/services/game/foes/create";
import { mindOf } from "~/app/services/game/foes/mind";
import { readyProgress, startGame } from "~/app/test/game";

import { mapFloor } from "./floor-map";

/** A floor nobody asked about. */
const HERE = { place: "floor", floor: 2, progress: readyProgress() } as const;

/** A row of rooms, each with a door to the next one, of which the first ones were walked. */
function corridor(length: number, walked: number, fixtures: Record<number, Fixture["kind"]> = {}) {
	let { room } = startGame(7);
	let rooms = Array.from({ length }, (_, id): Room => {
		let kind = fixtures[id];
		return {
			...room,
			id,
			at: { x: id, y: 0 },
			doors: { ...(id > 0 && { left: id - 1 }), ...(id < length - 1 && { right: id + 1 }) },
			fixtures: kind === undefined ? [] : [{ kind, x: 0, y: 0 }],
			visited: id < walked,
		};
	});
	return { ...HERE, room: rooms[0]!, rooms };
}

const SPACE = { width: 280, height: 130 };

test("shows the rooms walked and the ones behind their doors, and nothing further", () => {
	let { rooms } = mapFloor(corridor(5, 2), SPACE);
	expect(rooms.map(({ id, state }) => [id, state])).toEqual([
		[0, "here"],
		[1, "visited"],
		[2, "seen"],
	]);
});

test("a room not walked yet keeps what it has to itself", () => {
	let floor = corridor(3, 1, { 0: "stairs-up", 1: "stairs-down" });
	expect(mapFloor(floor, SPACE).rooms.map(({ marks }) => marks)).toEqual([["stairs-up"], []]);
});

test("a chest is marked until it is opened", () => {
	let floor = corridor(1, 1, { 0: "chest" });
	expect(mapFloor(floor, SPACE).rooms[0]!.marks).toEqual(["chest"]);
	floor.rooms[0]!.fixtures[0]!.isOpen = true;
	expect(mapFloor(floor, SPACE).rooms[0]!.marks).toEqual([]);
});

test("a sanctuary is marked once it was walked, on this trip or on another", () => {
	let floor = corridor(3, 1);
	let room = floor.rooms[1]!;
	floor.rooms[1] = { ...room, world: { ...room.world!, kind: "sanctuary" } };
	let marks = () => mapFloor(floor, SPACE).rooms[1]!.marks;
	expect(marks()).toEqual([]);
	floor.rooms[1].known = true;
	expect(marks()).toEqual(["sanctuary"]);
});

test("the guardian of a cleared floor is marked before finding it, until it falls", () => {
	let floor = corridor(3, 1, { 1: "chest" });
	let guardian = createFoe(1, "guardian", { x: 160, y: 100 });
	floor.rooms[1] = { ...floor.rooms[1]!, foes: [guardian] };
	expect(mapFloor(floor, SPACE).rooms[1]!.marks).toEqual(["guardian"]);
	mindOf(guardian).beaten = true;
	expect(mapFloor(floor, SPACE).rooms[1]!.marks).toEqual([]);
});

test("marks what somebody asked about, also in a room not walked yet, until it is done", () => {
	let floor = corridor(2, 1);
	let progress = readyProgress();
	let request = {
		id: "request-1",
		from: "neighbor-1",
		tale: 2,
		floor: 2,
		goal: { kind: "find", thing: "cane" },
		pay: 9,
		spot: { room: 1, x: 80, y: 80 },
		isDone: false,
	} satisfies TakenRequest;
	progress.requests.taken = [request];
	expect(mapFloor({ ...floor, progress }, SPACE).rooms[1]!.marks).toEqual(["request"]);
	progress.requests.taken = [{ ...request, isDone: true }];
	expect(mapFloor({ ...floor, progress }, SPACE).rooms[1]!.marks).toEqual([]);
});

test("every way joins two rooms of the map", () => {
	let { rooms, ways } = mapFloor(corridor(4, 3), SPACE);
	for (let way of ways) {
		let ends = rooms.filter(({ width, x }) => x + width === way.x || x === way.x + way.width);
		expect(ends).toHaveLength(2);
	}
});

describe.each([
	["a computer", 280, 140],
	["a phone held sideways", 280, 78],
	["a phone held upright", 192, 250],
])("on %s", (_, width, height) => {
	test("a floor of seven rooms by six fits", () => {
		let { rooms } = corridor(42, 42);
		let all = rooms.map((room, id) => ({ ...room, at: { x: id % 7, y: Math.floor(id / 7) } }));
		let map = mapFloor({ ...HERE, room: all[0]!, rooms: all }, { width, height });
		expect(map.width).toBeLessThanOrEqual(width);
		expect(map.height).toBeLessThanOrEqual(height);
	});
});

test("a room walked on an earlier trip keeps its stairs and its chest", () => {
	let floor = corridor(4, 1, { 1: "chest", 2: "stairs-down" });
	for (let id of [1, 2]) floor.rooms[id]!.known = true;
	let { rooms } = mapFloor(floor, SPACE);
	expect(rooms.map(({ marks, state }) => [state, marks])).toEqual([
		["here", []],
		["visited", ["chest"]],
		["visited", ["stairs-down"]],
		["seen", []],
	]);
});
