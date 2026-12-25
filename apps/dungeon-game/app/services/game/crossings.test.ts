/**
 * What happens when the parts of a floor meet, played with the buttons: a rival that is the last foe
 * standing, the foes that never become one, and a floor closed and opened with all of them on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { growthAt, readyProgress } from "../../test/game";

import type { Foe, GameEvent } from "./types";

import { Game, NO_CONTROLS } from "./engine";
import { createFoe } from "./foes/create";
import { makeOf } from "./foes/guardian";
import { plainWeapon } from "./gear";
import { DEFAULT_LOOK } from "./look";
import { wakeWith } from "./risen";
import { raiseRival } from "./rivals/rivals";
import { nothing } from "./rivals/state";
import { readSave, SAVE_VERSION } from "./save";

/** What the bag of these tests holds, and a rival takes. */
const SWORD = plainWeapon("sword", "steel", "long-sword");

/** A game whose character is on a floor in a common fight that has nobody in it yet. */
function goDown(): Game {
	let progress = { ...readyProgress(), growth: growthAt(9) };
	progress.bag = { ...progress.bag, items: [structuredClone(SWORD)] };
	let game = new Game(3, progress);
	game.travelTo(4);
	game.current = game.rooms.find(({ foes, id }) => id > 0 && foes.length > 0)!.id;
	game.room.foes = [];
	game.room.visited = true;
	return game;
}

/** Has a foe beat a character who stands still with a single wound left. */
function fallTo(game: Game, foe: Foe): void {
	game.room.foes = [foe];
	foe.action = { kind: "hunt", time: 0 };
	Object.assign(game.hero, { x: foe.x, y: foe.y + 20, wounds: 2, facing: "down" });
	for (let time = 0; time < 40 && game.hero.action.kind !== "fallen"; time += 1 / 60)
		game.step(NO_CONTROLS);
	expect(game.hero.action.kind).toBe("fallen");
	expect(game.lastBlow).toMatchObject({ by: "foe", species: foe.species });
}

/** Strikes the last hit of a foe, and answers all that happens until it is gone. */
function finish(game: Game, foe: Foe): GameEvent[] {
	foe.life = 0.01;
	foe.shield = null;
	foe.armor.protection = 0;
	foe.action = { kind: "hunt", time: 0 };
	game.strikeFoe(foe, { power: 100_000, direction: { x: 1, y: 0 } });
	for (let i = 0; i < 90; i++) game.step(NO_CONTROLS);
	return game.takeEvents();
}

/** Puts a rival with the sword of these tests in the room of the character. */
function addRival(game: Game): Foe {
	let at = { x: 160, y: 100 };
	let rival = {
		id: "rival-1",
		name: "Osk",
		species: "skeleton" as const,
		floor: game.floor,
		room: game.current,
		...at,
		rank: 1 as const,
		traits: [],
		holds: { ...nothing(), items: [structuredClone(SWORD)] },
	};
	game.progress.rivals = { made: 1, waiting: [rival] };
	let foe = raiseRival(rival, 50, at);
	game.room.foes.push(foe);
	return foe;
}

describe("a rival and the guardian of its floor", () => {
	test("a rival has to fall for its floor to be cleared, and gives back what it took as it answers", () => {
		let game = goDown();
		game.progress.bag.items = [];
		for (let room of game.rooms) room.foes = [];
		let rival = addRival(game);
		let common = createFoe(1, "skeleton", { x: 80, y: 100 }, { floor: game.floor });
		game.room.foes.push(common);
		game.hero.wounds = -1000;

		expect(finish(game, common).map(({ kind }) => kind)).not.toContain("answered");
		let kinds = finish(game, rival).map(({ kind }) => kind);
		expect(kinds).toContain("rival-beaten");
		expect(kinds).toContain("answered");
		expect(game.progress.bag.items).toContainEqual(expect.objectContaining({ id: "sword" }));
	});

	test("neither a guardian nor a body that got up stays as a rival", () => {
		let guarded = goDown();
		let guardian = createFoe(1, "guardian", { x: 160, y: 100 }, { floor: 4 });
		fallTo(guarded, makeOf(guardian, "caves"));
		expect(guarded.progress.rivals.waiting).toEqual([]);

		let haunted = goDown();
		let body = createFoe(1, "fallen", { x: 160, y: 100 }, { floor: 4 });
		fallTo(haunted, wakeWith(body, plainWeapon("on-it", "iron", "long-sword"), 0));
		expect(haunted.progress.rivals.waiting).toEqual([]);
	});
});

test("a floor closed with a rival, a champion's traits, a risen body and a guardian opens with them all", async () => {
	let game = goDown();
	addRival(game);
	let { floor } = game;
	game.room.foes.push(
		createFoe(
			51,
			"guard",
			{ x: 100, y: 100 },
			{ floor, strong: true, traits: ["burst", "thirst"] },
		),
		wakeWith(createFoe(52, "fallen", { x: 120, y: 120 }, { floor }), structuredClone(SWORD), 0),
		makeOf(createFoe(53, "guardian", { x: 200, y: 100 }, { floor }), "forge"),
	);
	let { progress, seed } = game;
	let trip = game.describeTrip();
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
	);
	if (!isSuccess(read)) throw read.error;
	expect(read.data.trip).not.toBeNull();
	let opened = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
	let byId = new Map(opened.room.foes.map((foe) => [foe.id, foe]));
	expect(byId.get(50)?.rival).toBe("rival-1");
	expect(byId.get(51)?.traits).toEqual(["burst", "thirst"]);
	expect(byId.get(52)?.risen?.item).toMatchObject({ id: "sword" });
	expect(byId.get(53)?.stratum).toBe("forge");
});
