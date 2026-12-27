/**
 * What is heard of the webs and what they light: each cut sounds once, and only one on fire gives light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { touchAt, touchDetail } from "~/app/services/game/styles/detail";
import { WEBS } from "~/app/services/game/styles/loom/webs";
import { createFight, run } from "~/app/test/foes";

import { hearDetail } from "./draw";
import { LOOM_STAGE } from "./loom";

/** Where the web of a test hangs. */
const AT = { x: 160, y: 80 };

/** A room with a web away from the character, and what it lights and sounds like from now on. */
function inLoom() {
	let game = createFight([]);
	let laid = { things: [AT] };
	let spent: number[] = [];
	game.room.world = {
		detail: { style: "loom", laid, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		slits: [],
		fixtures: [],
		harshness: 0,
	} as unknown as RoomWorld;
	let lights = () =>
		LOOM_STAGE.lights!({ laid, spent, room: game.room } as unknown as Parameters<
			NonNullable<typeof LOOM_STAGE.lights>
		>[0]);
	let listen = (seconds: number) => {
		let names: string[] = [];
		for (let time = 0; time < seconds; time += FIXED_STEP) {
			run(game, FIXED_STEP);
			names.push(...hearDetail(game, time, time + FIXED_STEP).map(([name]) => name));
		}
		return names;
	};
	return { game, lights, listen };
}

test("a web is heard once as it is cut", () => {
	let { game, lights, listen } = inLoom();
	expect(listen(0.2)).toEqual([]);
	touchDetail(game, touchAt(AT, 8, "slash"));
	expect(lights()).toEqual([]);
	expect(listen(0.5)).toEqual(["loom-cut"]);
});

test("one on fire is heard once and lights the room until it is ash", () => {
	let { game, lights, listen } = inLoom();
	listen(0.1);
	touchDetail(game, touchAt(AT, 8, "fire"));
	expect(lights()).toHaveLength(1);
	expect(listen(WEBS.flares + 0.2)).toEqual(["loom-flare"]);
	expect(lights()).toEqual([]);
});
