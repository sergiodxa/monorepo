/**
 * Every small wrong detail has its drawing on the sheet of any stratum, and a room with one asks a frame for no more
 * than the same room without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { OddityId } from "~/app/services/game/world/oddities";
import type { StratumId, WorldRoom } from "~/app/services/game/world/types";

import { createFloor, TILE } from "~/app/services/game/floor";
import { newWorld } from "~/app/services/game/world/memory";
import { canBeOdd, ODDITY_IDS, placesFor, shapeOf } from "~/app/services/game/world/oddities";

import { createStratum } from "../strata/index";
import { layWorld } from "../strata/scene";

import { isUnderOddity, layOddity } from "./index";

/** What a room is laid for. */
const PLACE = { place: "floor", seed: 3, floor: 1 } as const;

/** The sheets already painted, since each takes a while and the details of a stratum share one. */
const SHEETS = new Map<StratumId, ReturnType<typeof createStratum>>();

/** The sheet of a stratum, painted the first time a test asks for it. */
function sheetOf(stratum: StratumId): ReturnType<typeof createStratum> {
	let sheet = SHEETS.get(stratum) ?? createStratum(stratum);
	SHEETS.set(stratum, sheet);
	return sheet;
}

/** A room of the first floors with a place for a detail, and that place. */
function roomFor(id: OddityId): { room: WorldRoom; at: { x: number; y: number } } {
	let world = newWorld({ seed: 3, run: "a" });
	for (let floor = 1; floor <= 15; floor++) {
		for (let room of createFloor(3, { floor, world }) as WorldRoom[]) {
			if (!canBeOdd(room.world, id)) continue;
			let [at] = placesFor(room, id);
			if (at !== undefined) return { room, at };
		}
	}
	throw new Error(`No room has a place for ${id}`);
}

describe.each(ODDITY_IDS)("the detail %s", (id) => {
	test("has its drawing on the sheet, with a color for each key", () => {
		let { palette, tiles } = sheetOf(shapeOf(id).fits[0]!);
		let laid = layOddity({ id, x: 0, y: 0 });

		expect(laid.length).toBeGreaterThan(0);
		for (let { tile } of laid) {
			let keys = new Set(tiles[tile]!.join("").replaceAll(".", ""));
			expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
		}
	});

	test("leaves no more to draw in a frame than its room had, but for the one picture of a table", () => {
		let { at, room } = roomFor(id);
		let { world } = room;
		let before = layWorld(room, PLACE);
		let after = layWorld({ ...room, world: { ...world, oddity: { id, ...at } } }, PLACE);
		let eachFrame = ({ lamps, moving, pillars, stands, veins }: typeof before) =>
			lamps.length + moving[0]!.length + pillars.length + stands.length + veins.length;

		expect(eachFrame(after)).toBeLessThanOrEqual(eachFrame(before) + (id === "table" ? 1 : 0));
		expect(after).not.toEqual(before);
	});
});

test("a detail on the wall has no crystal shining behind it", () => {
	let { at, room } = roomFor("washing");
	let oddity = { id: "washing", ...at } as const;
	for (let seed = 1; seed < 40; seed++) {
		let world = { ...room.world, oddity };
		let { ground, veins } = layWorld({ ...room, world }, { ...PLACE, seed });

		expect(veins.filter((vein) => isUnderOddity(vein, oddity))).toEqual([]);
		expect(
			ground.filter((one) => /^(vein|niche)/.test(one.tile) && isUnderOddity(one, oddity)),
		).toEqual([]);
	}
});

test("a room that a king took shows no detail", () => {
	let { at, room } = roomFor("puddle");
	let world = { ...room.world, kind: "court", oddity: { id: "puddle", ...at } } as const;
	let { ground } = layWorld({ ...room, world }, PLACE);

	expect(ground.some(({ tile }) => tile.startsWith("oddity"))).toBe(false);
	expect(at.x % TILE).toBe(0);
});
