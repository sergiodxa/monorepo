/**
 * What the poisoned pools lay on the floor, give away in the dark and let hear: every tile in the green of the nest,
 * a light over each pool, and bubbles that get louder up close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Pools } from "~/app/services/game/styles/reef/pools";
import type { RoomWorld } from "~/app/services/game/world/types";

import { startGame } from "~/app/test/game";
import { REEF_LOOK } from "~/resources/art/styles/reef/look";

import { hearDetail } from "./draw";
import { REEF_STAGE } from "./reef";

/** Two pools far from each other. */
const POOLS: Pools = {
	tiles: [
		{ column: 3, row: 5 },
		{ column: 4, row: 5 },
		{ column: 15, row: 8 },
		{ column: 15, row: 9 },
	],
};

test("every tile of a pool is laid in the green of the nest", () => {
	let { tiles } = REEF_LOOK.draw();
	let names: string[] = [];
	REEF_STAGE.ground!(
		...([
			{},
			{ laid: POOLS, scene: { time: 0 }, put: (name: string) => names.push(name) },
		] as unknown as Parameters<NonNullable<typeof REEF_STAGE.ground>>),
	);
	expect(names.length).toBeGreaterThanOrEqual(POOLS.tiles.length);
	expect(names.filter((name) => tiles[name] === undefined)).toEqual([]);
});

test("each pool gives light of its own", () => {
	let lights = REEF_STAGE.lights!({ laid: POOLS } as unknown as Parameters<
		NonNullable<typeof REEF_STAGE.lights>
	>[0]);
	expect(lights).toHaveLength(2);
});

test("the bubbles are heard now and then, louder up close", () => {
	let volumeAt = (x: number, y: number): number => {
		let game = startGame(1);
		Object.assign(game.hero, { x, y });
		game.room.world = { detail: { style: "reef", laid: POOLS, spent: [] } } as unknown as RoomWorld;
		let sounds = hearDetail(game, 0, 5);
		expect(sounds).toHaveLength(1);
		return sounds[0]![1];
	};
	expect(volumeAt(64, 88)).toBeGreaterThan(volumeAt(160, 180));
});
