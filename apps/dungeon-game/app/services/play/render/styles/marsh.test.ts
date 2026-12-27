/**
 * What is heard of the puffballs and what they light: a skin that stretches once as each is set off, and a light that
 * grows as it swells and goes out with its spores.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { createFight, run } from "~/app/test/foes";

import { hearDetail } from "./draw";
import { MARSH_STAGE } from "./marsh";

/** A room with a puffball under the character and another out of its reach. */
function inMarsh() {
	let game = createFight([]);
	let laid = {
		things: [
			{ x: 160, y: 165 },
			{ x: 60, y: 60 },
		],
	};
	let spent: number[] = [];
	game.room.world = {
		detail: { style: "marsh", laid, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		slits: [],
		fixtures: [],
		harshness: 0,
	} as unknown as RoomWorld;
	let lights = () =>
		MARSH_STAGE.lights!({ laid, spent, room: game.room } as unknown as Parameters<
			NonNullable<typeof MARSH_STAGE.lights>
		>[0]);
	return { game, lights };
}

test("a puffball is heard once as it is set off", () => {
	let { game } = inMarsh();
	let sounds = [];
	for (let time = 0; time < 1; time += FIXED_STEP) {
		run(game, FIXED_STEP);
		sounds.push(...hearDetail(game, time, time + FIXED_STEP));
	}
	expect(sounds.map(([name]) => name)).toEqual(["marsh-swell"]);
});

test("its light grows before it bursts, and goes out after", () => {
	let { game, lights } = inMarsh();
	let [whole] = lights();
	run(game, 0.2);
	expect(lights()).toHaveLength(2);
	expect(lights()[0]!.size).toBeGreaterThan(whole!.size);
	run(game, 1);
	expect(lights()).toHaveLength(1);
});
