/**
 * Each place has its music, the streets change theirs with the light, and a fight's comes in with the
 * first foe awake and leaves a while after the last one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { Foe, FoeSpecies } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { createFloor, createFoe } from "~/app/services/game/floor";
import { mindOf } from "~/app/services/game/foes/mind";
import { wakeTiamat } from "~/app/services/game/tiamat/fight";
import { startGame } from "~/app/test/game";

import type { Scene } from "./music-mood";

import { AFTERMATH, calmAfter, moodOf } from "./music-mood";

const CALM = Number.POSITIVE_INFINITY;

/** The post of the boss of the forest. */
const LAIR = { stratum: "forest", variant: false, x: 100, y: 100 } as const;

/** The game in view, by day. */
const PLAYING = { hour: 12, isTitle: false } as const;

/** A game in a place. */
function gameIn(place: Game["place"]): Game {
	let game = startGame(7);
	game.place = place;
	return game;
}

/** A game on the first floor, in a room with one foe. */
function gameWithFoe(): Game {
	let game = gameIn("floor");
	game.rooms = createFloor(7, { floor: 1 });
	game.room.foes = [createFoe(1, "bat", { x: 100, y: 100 }, { strong: false })];
	return game;
}

test.each([
	["home", 12, "indoors"],
	["interior", 23, "indoors"],
	["town", 12, "town"],
	["town", 23, "night"],
	["town", 3, "night"],
	["town", 18.5, "town"],
	["town", 19.5, "night"],
	["floor", 12, "dungeon"],
	["floor", 23, "dungeon"],
] as const)("%s at %d has %s", (place, hour, theme) => {
	expect(moodOf(gameIn(place), CALM, { hour, isTitle: false }).playing).toEqual([theme]);
});

test("the title has its own, with the place behind it ready", () => {
	let { next, playing } = moodOf(gameIn("town"), CALM, { hour: 23, isTitle: true });

	expect(playing).toEqual(["title"]);
	expect(next[0]).toBe("night");
});

test("the fight is ready before the first foe wakes", () => {
	expect(moodOf(gameIn("floor"), CALM, PLAYING).next[0]).toBe("fight");
});

describe("a fight", () => {
	test("goes over the dungeon's theme while a foe is awake", () => {
		let game = gameWithFoe();
		expect(calmAfter(CALM, game, 1)).toBe(CALM);

		game.room.foes[0]!.action = { kind: "hunt", time: 0 };
		expect(moodOf(game, calmAfter(CALM, game, 1), PLAYING).playing).toEqual(["dungeon", "fight"]);
	});

	test("lasts a few seconds after the last foe", () => {
		let game = gameWithFoe();
		game.room.foes = [];
		let calm = calmAfter(0, game, AFTERMATH - 1);
		expect(moodOf(game, calm, PLAYING).playing).toContain("fight");

		calm = calmAfter(calm, game, 1);
		expect(moodOf(game, calm, PLAYING).playing).toEqual(["dungeon"]);
	});

	test("ends at once on the way out", () => {
		expect(calmAfter(0, gameIn("town"), 0.1)).toBe(CALM);
	});
});

describe("a floor", () => {
	/** What sounds on a floor, in calm or in a fight. */
	function onFloor(scene: Scene, calm = CALM) {
		return moodOf(gameIn("floor"), calm, PLAYING, scene).playing;
	}

	test.each([
		["caves", ["dungeon"], ["dungeon", "fight"]],
		["forest", ["forest"], ["forest", "forest-fight"]],
		["ruins", ["ruins"], ["ruins", "ruins-fight"]],
		["forge", ["forge"], ["forge", "forge-fight"]],
		["frozen", ["frozen"], ["frozen", "frozen-fight"]],
		["abyss", ["abyss"], ["abyss", "abyss-fight"]],
	] as const)("of %s has its theme, and its fight over it", (stratum, calm, fight) => {
		expect(onFloor({ stratum })).toEqual(calm);
		expect(onFloor({ stratum }, 0)).toEqual(fight);
	});

	test.each([
		[1, []],
		[15, []],
		[16, ["heart-far"]],
		[31, ["heart-near"]],
		[61, ["heart-close"]],
		[200, ["heart-close"]],
	] as const)("number %d hears the heart as %j", (floor, heart) => {
		expect(onFloor({ floor })).toEqual(["dungeon", ...heart]);
	});

	test("of a city has the city's, with no heart under it", () => {
		expect(onFloor({ floor: 30, isCity: true })).toEqual(["city"]);
	});

	test("before a city gets the boss ready, and floor 75 whoever went before", () => {
		let game = gameIn("floor");
		expect(moodOf(game, CALM, PLAYING, { floor: 14 }).next).toContain("boss-1");
		expect(moodOf(game, CALM, PLAYING, { floor: 13 }).next).not.toContain("boss-1");
		expect(moodOf(game, CALM, PLAYING, { floor: 75 }).next).toContain("before");
	});
});

test.each([
	[1, 3, ["boss-1"]],
	[2, 3, ["boss-1", "boss-2"]],
	[3, 3, ["boss-1", "boss-2", "boss-3"]],
	[2, 2, ["boss-1", "boss-2", "boss-3"]],
	[5, 5, ["boss-1", "boss-2", "boss-3"]],
	[1, 1, ["boss-1"]],
] as const)("phase %d of %d of a boss plays %j", (phase, phases, layers) => {
	let mood = moodOf(gameIn("floor"), 0, PLAYING, { floor: 14, boss: { phase, phases } });
	expect(mood.playing).toEqual(layers);
});

test("whoever went before has their own, and the duel over it", () => {
	let game = gameIn("floor");
	expect(moodOf(game, 0, PLAYING, { before: { isFighting: false } }).playing).toEqual(["before"]);
	expect(moodOf(game, 0, PLAYING, { before: { isFighting: true } }).playing).toEqual([
		"before",
		"before-fight",
	]);
});

test("the ending covers wherever the character is", () => {
	expect(moodOf(gameIn("home"), CALM, PLAYING, { isEnding: true }).playing).toEqual(["ending"]);
});

describe("the game tells by itself", () => {
	/** A game on a deep floor, in a room of a world. */
	function gameDeep(floor: number, world: Partial<RoomWorld>): Game {
		let game = gameWithFoe();
		game.floor = floor;
		game.room.foes = [];
		game.room.world = {
			kind: "combat",
			stratum: "forest",
			rules: [],
			style: "forest",
			detail: null,
			harshness: 0,
			ground: [],
			slits: [],
			fixtures: [],
			veins: [],
			shut: false,
			boss: null,
			guardian: null,
			buildings: [],
			...world,
		};
		return game;
	}

	/** Puts a foe in the room, awake or not. */
	function meet(game: Game, species: FoeSpecies, isUp = true): Foe {
		let foe = createFoe(1, species, { x: 100, y: 100 }, { strong: false });
		if (isUp) foe.action = { kind: "hunt", time: 0 };
		game.room.foes = [foe];
		return foe;
	}

	test("which stratum it is, how deep, and whether it is a city", () => {
		expect(moodOf(gameDeep(20, {}), CALM, PLAYING).playing).toEqual(["forest", "heart-far"]);
		expect(moodOf(gameDeep(30, { kind: "city" }), CALM, PLAYING).playing).toEqual(["city"]);
	});

	test("that a boss woke, and that it changed at half of its life", () => {
		let game = gameDeep(29, { kind: "boss", boss: LAIR });
		meet(game, "arachne", false);
		expect(moodOf(game, CALM, PLAYING).playing).toEqual(["forest", "heart-far"]);

		let boss = meet(game, "arachne");
		expect(moodOf(game, 0, PLAYING).playing).toEqual(["boss-1"]);
		mindOf(boss).phase = 1;
		expect(moodOf(game, 0, PLAYING).playing).toEqual(["boss-1", "boss-2", "boss-3"]);
		mindOf(boss).phase = 2;
		expect(moodOf(game, 0, PLAYING).playing).toEqual(["boss-1", "boss-2", "boss-3"]);
	});

	test("which bar of Tiamat is left, with one more layer for each", () => {
		let game = gameDeep(89, { kind: "lair" });
		game.room.foes = [];
		wakeTiamat(game, { kind: "circle", x: 320, y: 220 });
		for (let [phase, playing] of [
			[0, ["boss-1"]],
			[1, ["boss-1", "boss-2"]],
			[2, ["boss-1", "boss-2", "boss-3"]],
		] as const) {
			game.room.tiamat!.phase = phase;
			expect(moodOf(game, 0, PLAYING).playing).toEqual(playing);
		}
	});

	test("that the boss fell, which ends its fight at once", () => {
		let game = gameDeep(29, { kind: "boss", boss: LAIR });
		expect(moodOf(game, 0.1, PLAYING).playing).toEqual(["forest", "heart-far"]);
		expect(moodOf(game, 0, PLAYING).playing).toContain("forest-fight");
	});

	test("that whoever went before waits, fights and gives up", () => {
		let game = gameDeep(75, { kind: "threshold", guardian: { x: 100, y: 100 } });
		expect(moodOf(game, CALM, PLAYING).playing).toEqual(["before"]);

		let foe = meet(game, "forerunner");
		expect(moodOf(game, 0, PLAYING).playing).toEqual(["before", "before-fight"]);
		mindOf(foe).beaten = true;
		expect(moodOf(game, 0, PLAYING).playing).toEqual(["before"]);
	});

	test("that the great door opens, which is the ending", () => {
		let game = gameDeep(75, { kind: "threshold" });
		game.encounter = { kind: "scene", scene: "yielding" };
		expect(moodOf(game, CALM, PLAYING).playing).not.toContain("ending");
		game.encounter = { kind: "scene", scene: "opening" };
		expect(moodOf(game, CALM, PLAYING).playing).toEqual(["ending"]);
	});

	test("and never holds more than eight themes at once", () => {
		for (let stratum of ["caves", "forest", "ruins", "forge", "frozen", "abyss"] as const) {
			for (let floor = 1; floor <= 90; floor++) {
				let { next, playing } = moodOf(gameDeep(floor, { stratum }), 0, PLAYING);
				expect(new Set([...playing, ...next]).size).toBeLessThanOrEqual(8);
			}
		}
	});
});
