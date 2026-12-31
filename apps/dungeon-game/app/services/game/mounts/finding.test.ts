/**
 * Meeting an animal: which floors have one, how the button calms it, and what a playthrough keeps of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { hold, press } from "../../../test/arena";
import { goDown, readyProgress, startGame } from "../../../test/game";
import { Game } from "../engine";
import { forebodingOn } from "../foreboding";
import { DEFAULT_LOOK } from "../look";
import { fits } from "../movement";
import { readSave, SAVE_VERSION } from "../save";

import { MET_FROM } from "./balance";
import { animalIn } from "./finding";
import { mountOf } from "./riding";
import { noMounts } from "./state";

/** A trip that has just come to a floor. */
function on(floor: number, seed = 3): Game {
	let game = startGame(seed);
	goDown(game);
	if (floor > 1) game.travelTo(floor);
	hold(game, {}, 0.05);
	return game;
}

/** The rooms of a floor where an animal waits. */
function shelters(game: Game): number[] {
	return game.rooms.filter((room) => animalIn(game, room) !== null).map(({ id }) => id);
}

/** Takes the character beside the animal of a floor. */
function approach(game: Game): void {
	let [animal] = game.progress.mounts.waiting.filter((one) => one.floor === game.floor);
	game.current = animal!.room;
	Object.assign(game.hero, { x: animal!.x + 18, y: animal!.y });
	hold(game, {}, 0.05);
}

/** Writes a playthrough at home and opens it again, with its progress changed. */
async function reopen(game: Game, change: (progress: Record<string, unknown>) => void) {
	let progress = structuredClone(game.progress);
	change(progress as unknown as Record<string, unknown>);
	let { seed } = game;
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress }),
	);
	if (!isSuccess(read)) throw read.error;
	return read.data;
}

describe("where it waits", () => {
	test("in one quiet room of every common floor after the first camp", () => {
		for (let seed of [1, 2, 3, 4]) {
			expect(shelters(on(MET_FROM - 1, seed))).toEqual([]);
			for (let floor of [4, 6, 8]) {
				let game = on(floor, seed);
				let [room, ...others] = shelters(game);
				expect(others).toEqual([]);
				expect(game.rooms.find(({ id }) => id === room)?.world?.kind).toBe("quiet");
				let animal = animalIn(game, { id: room! })!;
				expect(
					fits(
						game.rooms.find(({ id }) => id === room)!,
						animal,
					),
				).toBe(true);
			}
		}
	});

	test("never in a safe zone, nor beside a boss", () => {
		expect(shelters(on(5))).toEqual([]);
		expect(shelters(on(14))).toEqual([]);
	});

	test("in the same place for whoever leaves it for later", () => {
		let game = on(4);
		let before = shelters(game);
		game.travelTo(6);
		game.travelTo(4);
		expect(shelters(game)).toEqual(before);
	});

	test("the floor says there is one, and never where", () => {
		let game = on(4);
		expect(forebodingOn(game.progress, { floor: 4, rooms: [] })).toBe("animal");
	});
});

describe("calming it", () => {
	test("the button gets the character on it, and no other capybara waits after", () => {
		let game = on(4);
		approach(game);
		expect(game.nearby()?.kind).toBe("animal");
		expect(press(game, "dodge", 0.1)).toContain("mount-found");
		expect(game.hero.mount).toMatchObject({ kind: "capybara", isRidden: true });
		expect(game.progress.mounts).toMatchObject({
			found: ["capybara"],
			chosen: "capybara",
			waiting: [],
		});
		game.travelTo(6);
		expect(game.progress.mounts.waiting.map(({ kind }) => kind)).not.toContain("capybara");
	});

	test("from then on the button calls it, with no cheat in use", () => {
		let game = on(4);
		approach(game);
		press(game, "dodge", 0.1);
		press(game, "dodge", 0.1);
		expect(game.hero.mount?.isRidden).toBe(false);
		press(game, "dodge", 0.1);
		expect(game.hero.mount?.isRidden).toBe(true);
		expect(game.progress.cheats.used).toBe(false);
	});
});

describe("a playthrough that is saved", () => {
	test("keeps the animal", async () => {
		let game = on(4);
		approach(game);
		press(game, "dodge", 0.1);
		let { progress, seed } = await reopen(game, () => {});
		let opened = new Game(seed, progress);
		goDown(opened);
		hold(opened, {}, 0.05);
		expect(opened.hero.mount).toMatchObject({ kind: "capybara", isRidden: false });
	});

	test("from when there was only the capybara still rides it", async () => {
		let old = startGame(3, readyProgress());
		let { progress } = await reopen(old, (kept) => {
			kept["mounts"] = { found: ["capybara"], waiting: [] };
		});
		expect(progress.mounts).toEqual({ ...noMounts(), found: ["capybara"] });
		expect(mountOf(progress)).toBe("capybara");
	});

	test("from before there were animals can meet one on its next trip", async () => {
		let old = startGame(3, readyProgress());
		let { progress, seed } = await reopen(old, (kept) => delete kept["mounts"]);
		expect(progress.mounts).toEqual(noMounts());
		let opened = new Game(seed, progress);
		goDown(opened);
		opened.travelTo(4);
		expect(shelters(opened)).toHaveLength(1);
	});
});
