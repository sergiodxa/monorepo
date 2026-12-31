/**
 * The rooms still to come can be drawn and lived in: every piece is on their sheet with its colors, and
 * a person walks from the door to everything they can use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { CounterId } from "~/app/services/game/homes";
import type { Side } from "~/app/services/game/types";

import { COLLECTION, LIBRARY } from "~/app/services/game/balance";
import { HOME_STAGES } from "~/app/services/game/economy/state";
import { TILE } from "~/app/services/game/floor";
import {
	createHomeOf,
	createVisitRoom,
	hasVisitRoom,
	homeRoomOf,
	keeperSpotOf,
} from "~/app/services/game/homes";

import { layRoom } from "../layout";
import { HOME_TILES } from "../tiles";

import type { RoomId, WallsId } from "./rooms";

import { createFurniture } from "./furniture";
import { furnishRoom, postsOf, ROOM_IDS, statueAt, WALLS } from "./rooms";

const KIT = createFurniture();

/** Every room of the homes, with the home it is in, by its name. */
const CHAMBERS = new Map(
	HOME_STAGES.flatMap((stage) => createHomeOf(stage)).flatMap((room) => {
		let id = homeRoomOf(room);
		return id === null ? [] : [[id, room] as const];
	}),
);

/** Whether a room is the inside of a building that opens for its counter. */
function isVisit(id: RoomId): id is CounterId {
	return hasVisitRoom(id as CounterId);
}

/** The room the rules walk through under a furnished one. */
function roomUnder(id: RoomId) {
	return isVisit(id) ? createVisitRoom(id) : CHAMBERS.get(id)!;
}

/** Every place a person reaches from a tile, as column and row. */
function reachable(tiles: ReadonlyArray<string>, from: [number, number]): Set<string> {
	let found = new Set<string>();
	let queue: [number, number][] = [from];
	while (queue.length > 0) {
		let [column, row] = queue.pop()!;
		if (tiles[row]?.[column] !== "." || found.has(`${column},${row}`)) continue;
		found.add(`${column},${row}`);
		queue.push([column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]);
	}
	return found;
}

test("the sheet of furniture has whole tiles and a color for each key", () => {
	for (let grid of Object.values(KIT.tiles)) {
		expect(grid.map((row) => row.length)).toEqual(Array.from({ length: 32 }, () => 32));
		let keys = new Set(grid.join("").replaceAll(".", ""));
		expect([...keys].filter((key) => KIT.palette[key] === undefined)).toEqual([]);
	}
});

test("every room of every home is furnished, and nothing else is", () => {
	expect([...CHAMBERS.keys(), "bank", "house-1", "house-5"].sort()).toEqual([...ROOM_IDS].sort());
});

describe.each(ROOM_IDS)("%s", (id: RoomId) => {
	let { interior, spots, tiles } = furnishRoom(id, KIT.tiles);

	test("has all its pieces on the sheet", () => {
		expect(interior.flat.length).toBeGreaterThan(0);
		for (let piece of interior.standing) expect(piece.tiles.length).toBeGreaterThan(0);
		let drawn = [...interior.flat, ...interior.standing.flatMap((piece) => piece.tiles)];
		expect(drawn.filter(({ tile }) => !(tile in KIT.tiles))).toEqual([]);
	});

	test.runIf(spots.bookcase !== undefined)("has a bookcase that fills up in steps", () => {
		let looks = interior.bookcase!.map(({ tiles: pieces }) =>
			pieces.flatMap(({ tile }) => KIT.tiles[tile]!).join(),
		);
		expect(looks).toHaveLength(LIBRARY.steps.length + 1);
		expect(new Set(looks).size).toBe(looks.length);
	});

	test.runIf(spots.showcase !== undefined)("has a showcase that fills up in steps", () => {
		let looks = interior.showcase!.map(({ tiles: pieces }) =>
			pieces.flatMap(({ tile }) => KIT.tiles[tile]!).join(),
		);
		expect(looks).toHaveLength(COLLECTION.steps.length + 1);
		expect(new Set(looks).size).toBe(looks.length);
	});

	test("keeps its tall pieces against the far wall", () => {
		let tall = interior.standing.filter(
			({ foot, tiles: pieces }) => foot - Math.min(...pieces.map(({ y }) => y)) > 40,
		);
		for (let { foot } of [...tall, ...(interior.bookcase ?? []), ...(interior.showcase ?? [])]) {
			expect(foot).toBeLessThanOrEqual(8 * 16);
		}
	});

	test("shows its beams whole, with nothing before them", () => {
		if (isVisit(id) || id === "cottage") return;
		let { bookcase = [], flat, showcase = [], standing } = interior;
		let pieces = [
			...flat,
			...standing.flatMap((one) => one.tiles),
			...(bookcase[0]?.tiles ?? []),
			...(showcase[0]?.tiles ?? []),
		];
		for (let column of postsOf(id)) {
			let left = column * TILE + 4;
			let covered = pieces.filter(({ tile, x, y }) =>
				KIT.tiles[tile]!.some((row, down) =>
					Array.from(row).some((key, across) => {
						let at = { x: x + across / 2, y: y + down / 2 };
						if (key === "." || at.y < 3 * TILE || at.y >= 5 * TILE) return false;
						return at.x >= left && at.x < left + 8;
					}),
				),
			);
			expect(covered).toEqual([]);
			for (let spot of [spots.statue, spots.chest]) {
				if (spot !== undefined) expect(Math.abs(spot.x - left - 4)).toBeGreaterThan(14);
			}
		}
	});

	test("has walls and a floor with colors", () => {
		let palette = WALLS[isVisit(id) ? id : (roomUnder(id).home as WallsId)];
		let { ground } = layRoom({ id: 0, tiles }, { place: "home", seed: 1, floor: 0, posts: [10] });
		let keys = new Set(ground.flatMap(({ tile }) => Array.from(HOME_TILES[tile]!.join(""))));
		expect([...keys].filter((key) => key !== "." && palette[key] === undefined)).toEqual([]);
	});

	test("is as solid as the room the rules walk through", () => {
		let room = roomUnder(id);
		expect(room.tiles).toEqual(tiles);
		for (let { kind, x, y } of room.fixtures) {
			if (kind === "door") continue;
			expect(spots[kind as "bed" | "statue" | "counter"]).toEqual({ x, y });
		}
	});

	test.runIf(isVisit(id))("keeps who attends it behind the counter", () => {
		expect(keeperSpotOf(id as CounterId)).toEqual(spots.keeper);
	});

	test("lets a person walk to everything they use and to every opening", () => {
		let { doors } = roomUnder(id);
		let places = reachable(tiles, doors.down === undefined ? [9, 9] : [14, 9]);
		for (let side of Object.keys(doors) as Side[]) {
			let edge = { left: "0,6", right: "19,6", up: "14,0", down: "14,11" }[side];
			expect(places, side).toContain(edge);
		}
		for (let spot of ["bed", "statue", "chest", "bookcase", "showcase", "counter"] as const) {
			let at = spots[spot];
			if (at === undefined) continue;
			let near = [...places].some((place) => {
				let [column, row] = place.split(",").map(Number) as [number, number];
				return Math.hypot(column * 16 + 8 - at.x, row * 16 + 8 - at.y) < 30;
			});
			expect(near, spot).toBe(true);
		}
	});
});

test("the statue of each stage is made of something else, and keeps its shape", () => {
	let stages = ["room", "cottage", "house", "large-house", "mansion"] as const;
	let statues = stages.map((stage) => statueAt(stage, "tyr"));

	expect(new Set(statues.map(({ bitmap }) => bitmap.colors["b"])).size).toBe(stages.length);
	let shapes = statues.map(({ bitmap }) => bitmap.recolor("default").toImage().data.join());
	expect(new Set(shapes).size).toBe(1);
});
