/**
 * What is heard of the cracks and what they light: bubbles as each one swells, the jet once as it comes out, and a
 * glow that grows before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Cracks } from "~/app/services/game/styles/rivers/jets";
import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { JET } from "~/app/services/game/styles/rivers/jets";
import { startGame } from "~/app/test/game";

import { hearDetail } from "./draw";
import { RIVERS_STAGE } from "./rivers";

/** Three cracks, the first one close to the wall on the left. */
const CRACKS: Cracks = {
	at: [
		{ x: 40, y: 88 },
		{ x: 160, y: 88 },
		{ x: 280, y: 88 },
	],
};

/** Everything heard of the cracks in some seconds, with the character at a place of the room. */
function heard(x: number, seconds: number) {
	let game = startGame(1);
	Object.assign(game.hero, { x, y: 88 });
	game.room.world = {
		detail: { style: "rivers", laid: CRACKS, spent: [] },
	} as unknown as RoomWorld;
	let sounds = [];
	for (let time = 0; time < seconds; time += FIXED_STEP)
		sounds.push(...hearDetail(game, time, time + FIXED_STEP));
	return sounds;
}

test("each crack bubbles once and then spits once in every round", () => {
	let round = heard(160, JET.first + JET.every - JET.warning - 0.1).map(([name]) => name);
	expect(round.filter((name) => name === "rivers-bubble")).toHaveLength(3);
	expect(round.filter((name) => name === "rivers-jet")).toHaveLength(3);
	expect(round[0]).toBe("rivers-bubble");
});

test("a crack is quieter from the other side of the room", () => {
	let [near] = heard(40, JET.first);
	let [far] = heard(290, JET.first);
	expect(far![1]).toBeLessThan(near![1]);
});

test("a crack glows more as it swells, and most while it spits", () => {
	let sizeAt = (clock: number) =>
		RIVERS_STAGE.lights!({ clock, laid: CRACKS, spent: [] } as unknown as Parameters<
			NonNullable<typeof RIVERS_STAGE.lights>
		>[0])[0]!.size!;
	let sizes = [0, JET.first - 1, JET.first - 0.1, JET.first + 0.1].map(sizeAt);
	expect(sizes).toEqual([...sizes].sort((one, other) => one - other));
	expect(new Set(sizes).size).toBe(4);
});
