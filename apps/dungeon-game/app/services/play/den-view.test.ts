/**
 * The view in the den of a dragon with a name: it leans toward the dragon only while there is a fight, keeps the
 * character in the window whatever its shape, and never jumps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { tilesOfDen } from "~/app/services/game/world/dens";
import { createFight } from "~/app/test/foes";

import { Lean, leanFor } from "./den-view";

/** An upright phone, a phone on its side and a computer, in pixels of the game. */
const WINDOWS = [
	{ width: 180, height: 320 },
	{ width: 320, height: 148 },
	{ width: 384, height: 216 },
];

/** A den with Typhon in the middle, awake or not. */
function den(awake: boolean) {
	let game = createFight([{ species: "typhon", at: { x: 240, y: 172 } }], {
		at: { x: 28, y: 166 },
		awake,
		floor: 104,
		tiles: tilesOfDen("typhon", { left: 0 }),
	});
	Object.assign(game.room, { world: { ...game.room.world, kind: "boss" } });
	return game;
}

test("leans toward an awake dragon and keeps the character in every window", () => {
	let { hero, room } = den(true);
	for (let view of WINDOWS) {
		let { x, y } = leanFor(room, hero, view);
		expect(x).toBeGreaterThan(30);
		expect(x).toBeLessThanOrEqual(view.width / 2 - 40);
		expect(Math.abs(y)).toBeLessThanOrEqual(Math.max(0, view.height / 2 - 70));
	}
});

test("stays on the character while the dragon sleeps and once it falls", () => {
	let asleep = den(false);
	expect(leanFor(asleep.room, asleep.hero, WINDOWS[0]!)).toEqual({ x: 0, y: 0 });
	let over = den(true);
	over.room.foes[0]!.life = 0;
	over.room.foes = [];
	expect(leanFor(over.room, over.hero, WINDOWS[0]!)).toEqual({ x: 0, y: 0 });
});

test("goes there little by little", () => {
	let lean = new Lean();
	let last = 0;
	for (let frame = 1; frame <= 180; frame++) {
		lean.follow({ x: 80, y: 0 }, frame / 60);
		expect(lean.at.x - last).toBeLessThan(4);
		last = lean.at.x;
	}
	expect(last).toBeGreaterThan(79);
});
