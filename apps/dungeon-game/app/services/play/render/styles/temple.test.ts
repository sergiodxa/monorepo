/**
 * What is heard of the floodgate and what it lays on the floor: three creaks before each flood, the water once as it
 * comes in and once as it leaves, and as many tiles of it as are wet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import type { Basin } from "~/app/services/game/styles/temple/basin";
import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { FLOOD, floodAt, wetTiles } from "~/app/services/game/styles/temple/basin";
import { startGame } from "~/app/test/game";
import { TEMPLE_LOOK } from "~/resources/art/styles/temple/look";

import { hearDetail } from "./draw";
import { TEMPLE_STAGE } from "./temple";

/** A gate over a basin of two columns and five rows. */
const BASIN: Basin = {
	gate: { column: 9, row: 3 },
	tiles: [0, 1, 2, 3, 4].flatMap((far) => [9, 10].map((column) => ({ column, row: 3 + far, far }))),
};

/** The tiles of the stage a moment lays, by name; the studio paints its effects later, so its timers wait. */
function laidAt(clock: number): string[] {
	let names: string[] = [];
	let nothing = new Proxy({}, { get: () => () => undefined, set: () => true });
	let brush = { context: nothing } as unknown as Parameters<
		NonNullable<typeof TEMPLE_STAGE.ground>
	>[0];
	TEMPLE_STAGE.ground!(brush, {
		clock,
		laid: BASIN,
		spent: [],
		put: (name: string) => names.push(name),
	} as unknown as Parameters<NonNullable<typeof TEMPLE_STAGE.ground>>[1]);
	return names;
}

test("the gate creaks three times, and the water is heard as it comes in and as it leaves", () => {
	let game = startGame(1);
	game.room.world = { detail: { style: "temple", laid: BASIN, spent: [] } } as unknown as RoomWorld;
	let sounds: string[] = [];
	for (let time = 0; time < FLOOD.every; time += FIXED_STEP)
		sounds.push(...hearDetail(game, time, time + FIXED_STEP).map(([name]) => name));
	let creaks = ["temple-creak", "temple-creak", "temple-creak"];
	expect(sounds).toEqual([...creaks, "temple-flood", "temple-drain"]);
});

test("lays as much water as there is, with tiles its look has", () => {
	vi.useFakeTimers();
	let tiles = TEMPLE_LOOK.draw().tiles;
	for (let clock of [0, FLOOD.first - 0.5, FLOOD.first + 0.3, FLOOD.first + 3]) {
		let names = laidAt(clock);
		let wet = wetTiles(BASIN, floodAt(BASIN, clock));
		expect(names.filter((name) => name.startsWith("flood-"))).toHaveLength(wet);
		expect(names.filter((name) => tiles[name] === undefined)).toEqual([]);
	}
	expect(laidAt(0)).toContain("gate-shut-0-upper");
	expect(laidAt(FLOOD.first + 3)).toContain("gate-open-0-upper");
	vi.useRealTimers();
});
