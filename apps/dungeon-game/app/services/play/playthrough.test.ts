/**
 * What the browser keeps of a playthrough: the trip in progress goes with it, a moment that cannot be
 * saved leaves the save before, and a life that ended never comes back from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import { Game } from "~/app/services/game/engine";
import { createFoe } from "~/app/services/game/floor";
import { newWorld } from "~/app/services/game/world/memory";
import { readyProgress } from "~/app/test/game";

import type { Play } from "./play";

import { Playthrough } from "./playthrough";
import { Run } from "./run";
import { Saving } from "./saving";

/** Where the browser keeps the playthrough. */
const KEY = "dungeon-game:save";

beforeEach(() => {
	let kept = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => void kept.set(key, value),
		removeItem: (key: string) => void kept.delete(key),
	});
});

/** A page with a character on floor 1, whose life may be the only one. */
function pageBelow({ hardcore = false } = {}) {
	let world = newWorld({ seed: 3, run: "this-one", hardcore });
	let engine = new Game(3, { ...readyProgress({ world }), god: "tyr" });
	engine.travelTo(1);
	let playthrough = new Playthrough({
		signal: new AbortController().signal,
		update: async () => {},
	});
	playthrough.engine = engine;
	let play = vi.fn();
	let ask = vi.fn();
	let page = {
		engine,
		playthrough,
		keeping: { ask },
		sounds: { play },
		update: async () => {},
	} as unknown as Play;
	return { ask, engine, page, playthrough, play };
}

/** Has the character fall where they are. */
function fall(engine: Game): void {
	for (let hit = 0; hit < 20 && engine.hero.action.kind !== "fallen"; hit++) {
		engine.hero.safe = 0;
		engine.strikeHero({ power: 999, direction: { x: 1, y: 0 } });
	}
	expect(engine.hero.action.kind).toBe("fallen");
}

describe("a playthrough saved on a floor", () => {
	test("keeps the trip, until the character is out of the dungeon", async () => {
		let { engine, playthrough } = pageBelow();
		expect(playthrough.save()).toBe(true);
		expect(playthrough.hasTrip).toBe(true);
		expect((await playthrough.stored())?.trip).toMatchObject({ floor: 1, room: 0 });

		engine.travelTo(0);
		playthrough.save();
		expect(playthrough.hasTrip).toBe(false);
		expect((await playthrough.stored())?.trip).toBeNull();
	});

	test("the rescue leaves no trip to go back to", async () => {
		let { engine, playthrough } = pageBelow();
		playthrough.save();
		fall(engine);
		engine.rescue();
		playthrough.save();

		expect((await playthrough.stored())?.trip).toBeNull();
	});

	test("a save asked for in a fight leaves the one before as it was", () => {
		let { engine, playthrough } = pageBelow();
		playthrough.save();
		let before = localStorage.getItem(KEY);
		engine.room.foes = [createFoe(1, "skeleton", { x: 200, y: 120 })];
		engine.alert();

		expect(playthrough.save()).toBe(false);
		expect(localStorage.getItem(KEY)).toBe(before);
	});

	test("an only life that ended below never opens again, even from a copy of the trip", async () => {
		let { engine, page, playthrough } = pageBelow({ hardcore: true });
		playthrough.save();
		let copy = localStorage.getItem(KEY)!;
		fall(engine);
		await new Run(page).end();
		expect(localStorage.getItem(KEY)).toBeNull();
		expect(playthrough.save()).toBe(false);

		localStorage.setItem(KEY, copy);
		expect(await playthrough.stored()).toBeNull();
	});
});

describe("asking for a save in the pause", () => {
	test("says that it was saved, or what has to end first", async () => {
		let { ask, engine, page, play } = pageBelow();
		let saving = new Saving(page);
		await saving.ask();
		expect(saving.said).toBe("done");
		expect(ask).toHaveBeenCalledOnce();
		expect(play).not.toHaveBeenCalled();

		engine.room.foes = [createFoe(1, "skeleton", { x: 200, y: 120 })];
		engine.alert();
		await saving.ask();
		expect(saving.said).toBe("fight");
		expect(play).toHaveBeenCalledWith("refuse", expect.any(Number));

		saving.forget();
		expect(saving.said).toBeNull();
	});

	test("says when the browser keeps nothing", async () => {
		let { page, playthrough } = pageBelow();
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("full");
			},
		});
		let saving = new Saving(page);
		await saving.ask();

		expect(saving.said).toBe("failed");
		expect(playthrough.hasTrip).toBe(false);
	});
});
