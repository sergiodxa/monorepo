/**
 * What is heard of the rails and what they light: three bells before the cart, the cart once as it comes in, and
 * its fire in the mouth it is about to come out of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Rails } from "~/app/services/game/styles/mine/rails";
import type { RoomWorld } from "~/app/services/game/world/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { TILE } from "~/app/services/game/floor";
import { CART } from "~/app/services/game/styles/mine/rails";
import { startGame } from "~/app/test/game";

import { hearDetail } from "./draw";
import { MINE_STAGE } from "./mine";

/** Rails across the room, whose first cart comes from the left. */
const RAILS: Rails = { along: "x", line: 6, from: 1, to: 18, isBack: false };

/** Everything heard of the rails in some seconds, with the character at a height of the room. */
function heard(y: number, seconds: number) {
	let game = startGame(1);
	Object.assign(game.hero, { x: 160, y });
	game.room.world = {
		detail: { style: "mine", laid: RAILS, spent: [] },
	} as unknown as RoomWorld;
	let sounds = [];
	for (let time = 0; time < seconds; time += FIXED_STEP)
		sounds.push(...hearDetail(game, time, time + FIXED_STEP));
	return sounds;
}

test("the bell rings three times before each cart, and the cart is heard once", () => {
	let bells = ["mine-bell", "mine-bell", "mine-bell", "mine-cart"];
	let pass = heard(6.5 * TILE, CART.first + 0.5);
	expect(pass.map(([name]) => name)).toEqual(bells);
	let both = heard(6.5 * TILE, CART.first + CART.every + 0.5);
	expect(both.map(([name]) => name)).toEqual([...bells, ...bells]);
});

test("the bell is quieter away from the rail", () => {
	let [near] = heard(6.5 * TILE, 6);
	let [far] = heard(TILE / 2, 6);
	expect(far![1]).toBeLessThan(near![1]);
});

test("a room without a detail, or one just walked into, is silent", () => {
	let game = startGame(1);
	expect(hearDetail(game, 0, 9)).toEqual([]);
});

test("its fire grows in the mouth the cart will come out of", () => {
	let lights = (clock: number) =>
		MINE_STAGE.lights!({ clock, laid: RAILS, spent: [] } as unknown as Parameters<
			NonNullable<typeof MINE_STAGE.lights>
		>[0]);
	let { first, warning } = CART;
	expect(lights(0)).toEqual([]);
	let [early] = lights(first - warning * 0.9);
	let [late] = lights(first - warning * 0.1);
	expect(early!.x).toBe(RAILS.from * TILE);
	expect(late!.size).toBeGreaterThan(early!.size!);
	let [running] = lights(first + 0.4);
	expect(running!.x).toBeGreaterThan(TILE);
});
