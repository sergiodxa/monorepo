/**
 * The rooms still to come can be drawn and lived in: every piece is on their sheet with its colors, and
 * a person walks from the door to everything they can use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { VisitId } from "~/app/services/game/homes";

import { LIBRARY } from "~/app/services/game/balance";
import { createHomeOf, createVisitRoom, keeperSpotOf } from "~/app/services/game/homes";

import { layRoom } from "../layout";
import { HOME_TILES } from "../tiles";

import type { RoomId } from "./rooms";

import { createFurniture } from "./furniture";
import { furnishRoom, statueAt } from "./rooms";

const KIT = createFurniture();
const ROOMS = ["cottage", "house", "large-house", "mansion", "bank", "workshop"] as const;

/** Every place a person reaches from the door, as column and row. */
function reachable(tiles: ReadonlyArray<string>): Set<string> {
	let found = new Set<string>();
	let queue: [number, number][] = [[9, 9]];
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

describe.each(ROOMS)("%s", (id: RoomId) => {
	let { interior, palette, spots, tiles } = furnishRoom(id, KIT.tiles);

	test("has all its pieces on the sheet", () => {
		expect(interior.flat.length).toBeGreaterThan(0);
		for (let piece of interior.standing) expect(piece.tiles.length).toBeGreaterThan(0);
		let drawn = [...interior.flat, ...interior.standing.flatMap((piece) => piece.tiles)];
		expect(drawn.filter(({ tile }) => !(tile in KIT.tiles))).toEqual([]);
	});

	test.runIf(id !== "bank" && id !== "workshop")("has a bookcase that fills up in steps", () => {
		let looks = interior.bookcase!.map(({ tiles: pieces }) =>
			pieces.flatMap(({ tile }) => KIT.tiles[tile]!).join(),
		);
		expect(looks).toHaveLength(LIBRARY.steps.length + 1);
		expect(new Set(looks).size).toBe(looks.length);
	});

	test("has walls and a floor with colors", () => {
		let { ground } = layRoom({ id: 0, tiles }, { place: "home", seed: 1, floor: 0 });
		let keys = new Set(ground.flatMap(({ tile }) => Array.from(HOME_TILES[tile]!.join(""))));
		expect([...keys].filter((key) => key !== "." && palette[key] === undefined)).toEqual([]);
	});

	test("is as solid as the room the rules walk through", () => {
		let room = id === "bank" || id === "workshop" ? createVisitRoom(id) : createHomeOf(id);
		expect(room.tiles).toEqual(tiles);
		for (let { kind, x, y } of room.fixtures) {
			if (kind === "door") continue;
			expect(spots[kind as "bed" | "statue" | "counter"]).toEqual({ x, y });
		}
	});

	test.runIf(id === "bank" || id === "workshop")("keeps who attends it behind the counter", () => {
		expect(keeperSpotOf(id as VisitId)).toEqual(spots.keeper);
	});

	test("lets a person walk from the door to everything they use", () => {
		let places = reachable(tiles);
		for (let spot of ["bed", "statue", "chest", "bookcase", "counter"] as const) {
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

	expect(new Set(statues.map(({ palette }) => palette["b"])).size).toBe(stages.length);
	expect(statues.every(({ grid }) => grid === statues[0]!.grid)).toBe(true);
});
