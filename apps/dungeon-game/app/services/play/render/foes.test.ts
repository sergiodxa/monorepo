/**
 * Checks which foes are in sight: the undergrowth covers whoever waits in it, and only until it wakes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { createFoe } from "~/app/services/game/floor";
import { furnishFloor } from "~/app/services/game/floors";
import { readyProgress } from "~/app/test/game";

import type { Scene } from "./scene";

import { foesInSight, nameTop, shotsOf } from "./foes";
import { lightsOf } from "./spells";

/** A game in a forest room whose left half is undergrowth. */
function inThicket(): Game {
	let game = new Game(7, readyProgress());
	game.rooms = furnishFloor(game.seed, game.progress, 12);
	game.current = 0;
	game.place = "floor";
	game.floor = 12;
	let { room } = game;
	room.world!.ground = room.tiles.map(() => '"'.repeat(10) + ".".repeat(10));
	return game;
}

test("undergrowth covers a foe that waits in it until it wakes", () => {
	let game = inThicket();
	let covered = createFoe(1, "wolf", { x: 60, y: 100 });
	let open = createFoe(2, "wolf", { x: 260, y: 100 });
	game.room.foes = [covered, open];

	expect(foesInSight(game)).toEqual([open]);
	covered.action = { kind: "hunt", time: 0 };
	expect(foesInSight(game)).toEqual([covered, open]);
});

test("a name goes over the names of the traits while those show, and back down after", () => {
	let foe = createFoe(1, "wolf", { x: 60, y: 100 });
	foe.noticed = 1;
	expect(nameTop(foe, 80)).toBe(80);
	foe.traits = ["ward"];
	let one = nameTop(foe, 80);
	foe.traits = ["ward", "thirst"];
	expect(one).toBeLessThan(80);
	expect(nameTop(foe, 80)).toBeLessThan(one);
	foe.noticed = 0;
	expect(nameTop(foe, 80)).toBe(80);
});

test("announces every shot of an attack where it will go", () => {
	let game = inThicket();
	let archer = createFoe(1, "frost-archer", { x: 260, y: 100 });
	game.room.foes = [archer];
	game.hero.x = 200;
	game.hero.y = 130;
	archer.action = { kind: "hunt", time: 0 };
	let still = {
		move: { x: 0, y: 0 },
		right: false,
		left: false,
		dodge: false,
		run: false,
		item: false,
	};
	let announced = shotsOf(game, archer);
	for (let step = 0; step < 1200 && game.arrows.length < 2; step++) {
		let ways = shotsOf(game, archer);
		if (ways.length > 0) announced = ways;
		game.step(still);
	}

	expect(announced.length).toBeGreaterThan(1);
	let flown = game.arrows.map(({ velocity: { x, y } }) => Math.atan2(y, x));
	expect(flown).toHaveLength(announced.length);
	for (let [index, { x, y }] of announced.entries()) {
		expect(flown[index]).toBeCloseTo(Math.atan2(y, x));
	}
});

test("the character on fire gives light, which fades with the flames", () => {
	let game = inThicket();
	let lights = () => lightsOf({ game, time: 1 } as Scene).filter(({ glow }) => glow === "fire");

	expect(lights()).toEqual([]);
	game.hero.burning = 2;
	let [whole] = lights();
	game.hero.burning = 0.1;
	let [last] = lights();
	expect(whole!.size).toBeGreaterThan(last!.size);
});
