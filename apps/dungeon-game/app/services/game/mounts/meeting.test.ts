/**
 * The meetings with the hare and the armadillo, played with the buttons: how each one is won, and how one is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Controls } from "../types";

import { hold, press } from "../../../test/arena";
import { goDown, readyProgress, startGame } from "../../../test/game";
import { Game } from "../engine";
import { wayTo } from "../movement";
import { TILE } from "../world/geometry";

import type { MountId } from "./kinds";
import type { WaitingMount } from "./state";

import { ARMADILLO, HARE } from "./balance";
import { animalIn } from "./finding";
import { noMounts } from "./state";

/** The common floors of the first stratum, which is where both of them live. */
const FLOORS = [4, 6, 7, 8, 9, 11, 12, 13] as const;

/** Seconds of play before a chase counts as one nobody wins. */
const LONG = 40;

/** A trip in the room of an animal of a kind, with every other one of its stratum found. */
function before(kind: MountId, seed = 3): { game: Game; animal: WaitingMount } {
	let others: MountId[] = ["capybara", kind === "hare" ? "armadillo" : "hare"];
	let progress = readyProgress();
	progress.mounts = { ...noMounts(), found: others, chosen: "capybara" };
	let game = new Game(seed, progress);
	goDown(game);
	for (let floor of FLOORS) {
		game.travelTo(floor);
		let animal = progress.mounts.waiting.find((one) => one.floor === floor && one.kind === kind);
		if (animal === undefined) continue;
		game.current = animal.room;
		return { game, animal };
	}
	throw new Error(`No floor has the ${kind}`);
}

/** Puts the character at a distance from an animal, where there is room to stand. */
function stand(game: Game, animal: WaitingMount, far: number): void {
	Object.assign(game.hero, { x: animal.x + far, y: animal.y });
	hold(game, {}, 1 / 60);
}

/** The keys that go to an animal around what stands between. */
function towards(game: Game, animal: WaitingMount): Partial<Controls> {
	return { move: wayTo(game.room, game.hero, animal) };
}

describe("the hare", () => {
	test("runs from whoever comes close, and the button finds nothing while it does", () => {
		let { animal, game } = before("hare");
		stand(game, animal, 30);
		let from = { x: animal.x, y: animal.y };
		hold(game, {}, 0.2);
		expect(game.room.animal?.mood).toBe("dashing");
		expect(game.nearby()?.kind).not.toBe("animal");
		expect(Math.hypot(animal.x - from.x, animal.y - from.y)).toBeGreaterThan(15);
	});

	test.each([1, 2, 3, 5, 7, 8])("is caught by whoever follows it, on seed %i", (seed) => {
		let { animal, game } = before("hare", seed);
		stand(game, animal, 30);
		let isCaught = false;
		for (let time = 0; time < LONG && !isCaught; time += 1 / 60) {
			hold(game, towards(game, animal), 1 / 60);
			if (game.nearby()?.kind !== "animal") continue;
			isCaught = press(game, "dodge", 0.05).includes("mount-found");
		}
		expect(isCaught).toBe(true);
		expect(game.hero.mount).toMatchObject({ kind: "hare", isRidden: true });
	});

	test("never leaves its room by a door", () => {
		for (let seed of [1, 2, 3, 4, 5, 6]) {
			let { animal, game } = before("hare", seed);
			for (let time = 0; time < 10; time += 1 / 60) {
				hold(game, towards(game, animal), 1 / 60);
				expect(animal.x).toBeGreaterThan(0);
				expect(animal.x).toBeLessThan(game.room.tiles[0]!.length * TILE);
				if (animalIn(game, game.room) === null) break;
			}
		}
	});

	test("goes away when nobody catches it in time", () => {
		let { animal, game } = before("hare");
		stand(game, animal, 30);
		hold(game, {}, HARE.patience + 2);
		expect(animalIn(game, game.room)).toBeNull();
		expect(game.progress.mounts.found).not.toContain("hare");
	});

	test("goes away from whoever leaves its room after a scare, and never before one", () => {
		let { animal, game } = before("hare");
		let home = animal.room;
		game.current = 0;
		hold(game, {}, 0.1);
		expect(animalIn(game, { id: home })).not.toBeNull();
		game.current = home;
		stand(game, animal, 30);
		game.current = 0;
		hold(game, {}, 0.1);
		expect(animalIn(game, { id: home })).toBeNull();
	});
});

describe("the armadillo", () => {
	test("waits in a room with a fight, and stays in its ball while there is one", () => {
		let { animal, game } = before("armadillo");
		expect(game.room.world?.kind).toBe("combat");
		expect(game.room.foes.length).toBeGreaterThan(0);
		game.progress.cheats.life = true;
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait + 0.5);
		expect(game.room.animal?.mood).toBe("waiting");
		expect(game.nearby()?.kind).not.toBe("animal");
	});

	test("opens for whoever waits beside it in a quiet room", () => {
		let { animal, game } = before("armadillo");
		game.room.foes = [];
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait - 0.5);
		expect(game.nearby()?.kind).not.toBe("animal");
		hold(game, {}, 1);
		expect(game.nearby()?.kind).toBe("animal");
		expect(press(game, "dodge", 0.05)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "armadillo", hearts: 4 });
	});

	test("closes again with a blow or when it is left alone", () => {
		let { animal, game } = before("armadillo");
		game.room.foes = [];
		stand(game, animal, 18);
		hold(game, {}, ARMADILLO.wait + 0.2);
		press(game, "right", 0.1);
		expect(game.room.animal?.mood).toBe("waiting");
		hold(game, {}, ARMADILLO.wait + 1.5);
		expect(game.room.animal?.mood).toBe("open");
		let away = ARMADILLO.far + 10;
		stand(game, animal, animal.x < 160 ? away : -away);
		expect(game.room.animal?.mood).toBe("waiting");
	});
});

describe("which one a floor has", () => {
	test("some floors have one and some none, and one already found never comes again", () => {
		let counts = { hare: 0, armadillo: 0, none: 0 };
		for (let seed = 1; seed <= 12; seed++) {
			let progress = readyProgress();
			progress.mounts = { ...noMounts(), found: ["capybara", "hare"] };
			let game = new Game(seed, progress);
			goDown(game);
			for (let floor of [6, 8, 11]) {
				game.travelTo(floor);
				let one = progress.mounts.waiting.find((animal) => animal.floor === floor);
				counts[(one?.kind ?? "none") as keyof typeof counts] += 1;
			}
		}
		expect(counts.hare).toBe(0);
		expect(counts.armadillo).toBeGreaterThan(5);
		expect(counts.none).toBeGreaterThan(10);
	});

	test("the capybara comes first for whoever has none", () => {
		let game = startGame(3);
		goDown(game);
		game.travelTo(6);
		expect(game.progress.mounts.waiting.map(({ kind }) => kind)).toEqual(["capybara"]);
	});
});
