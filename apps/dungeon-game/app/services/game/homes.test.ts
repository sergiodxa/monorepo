/**
 * The chest of every home: reached on foot from the door, opened with the button that uses things, and
 * with the room its home gives it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";

import { chestSlots } from "./economy/home";
import { HOME_STAGES } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { createHomeOf } from "./homes";
import { capacityOf, moveItem } from "./inventory";
import { createPart } from "./items";
import { wayTo } from "./movement";
import { HOME_SPOT } from "./start";

/** A game inside a home, by its door. */
function inside(stage: (typeof HOME_STAGES)[number]): Game {
	let progress = readyProgress();
	progress.economy.home = stage;
	let game = new Game(3, progress);
	game.rooms = [createHomeOf(stage)];
	Object.assign(game.hero, HOME_SPOT.door);
	return game;
}

/** Walks up to the chest, until it is what the button would use. */
function goToChest(game: Game): void {
	let chest = game.room.fixtures.find(({ kind }) => kind === "chest")!;
	for (let i = 0; i < 600 && game.nearby()?.kind !== "chest"; i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, chest) });
	}
	expect(game.nearby()?.kind).toBe("chest");
}

/** Presses the button that uses things, and lets it go. */
function use(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

describe.each(HOME_STAGES)("the chest of the %s", (stage) => {
	test("opens on foot from the door and holds the game until it is closed", () => {
		let game = inside(stage);
		goToChest(game);
		use(game);
		expect(game).toMatchObject({ storing: true, isPaused: true });
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("unlocked");

		let { x, y } = game.hero;
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
		expect(game.hero).toMatchObject({ x, y });

		game.closeChest();
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
		expect(game.hero.y).toBeGreaterThan(y);
		goToChest(game);
		use(game);
		expect(game.storing).toBe(true);
	});

	test("holds as much as the home gives it", () => {
		let { progress } = inside(stage);
		expect(capacityOf(progress, "chest")).toBe(chestSlots(progress.economy));
	});
});

test("what is put in the chest stays home through a trip", () => {
	let game = inside("room");
	game.progress.bag.items = [createPart("wing", 3)];
	goToChest(game);
	use(game);
	expect(isFailure(moveItem(game.progress, "part-wing", "chest"))).toBe(false);
	game.closeChest();
	goDown(game);

	expect(game.progress.bag.items).toEqual([]);
	expect(game.progress.chest.items).toEqual([createPart("wing", 3)]);
});
