/**
 * What only shows is heard too: foes about to attack, bosses without breath, spikes that rise, spells
 * in the air. A playthrough that opens is silent about what already was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { Foe, FoeSpecies } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { NO_CONTROLS } from "~/app/services/game/engine";
import { createFloor, createFoe } from "~/app/services/game/floor";
import { BOSS_OF } from "~/app/services/game/foes/bosses";
import { CAST } from "~/app/services/game/foes/parties";
import { SPIKES } from "~/app/services/game/world/balance";
import { newWorld, oldWorld } from "~/app/services/game/world/memory";
import { startGame } from "~/app/test/game";

import type { SoundName } from "./sounds";
import type { Spellcraft } from "./soundscape";

import { SoundPlayer } from "./sound-player";
import { SOUND_NAMES } from "./sounds";
import { Soundscape, soundsFor } from "./soundscape";

/** What a room of the world has when nothing is in it. */
const EMPTY: RoomWorld = {
	kind: "combat",
	stratum: "caves",
	rules: [],
	style: "caves",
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
};

/** Everything played, in order, and what was cut short. */
let heard: SoundName[] = [];
let hushed: SoundName[] = [];

/** A page's ears, whose player only notes what it is asked. */
function ears(): Soundscape {
	let player = new SoundPlayer();
	vi.spyOn(player, "play").mockImplementation((name) => {
		heard.push(name);
		return () => void hushed.push(name);
	});
	return new Soundscape(player);
}

/** A game on a floor with the character in an empty room. */
function gameBelow(): Game {
	let game = startGame(7);
	game.place = "floor";
	game.floor = 1;
	game.rooms = createFloor(7, { floor: 1 });
	game.room.foes = [];
	game.hero.x = 100;
	game.hero.y = 100;
	return game;
}

/** Puts an awake foe near the character. */
function meet(game: Game, species: FoeSpecies): Foe {
	let foe = createFoe(1, species, { x: 130, y: 100 }, { strong: false });
	foe.action = { kind: "hunt", time: 0 };
	game.room.foes = [foe];
	return foe;
}

beforeEach(() => {
	heard = [];
	hushed = [];
	vi.useFakeTimers();
});

afterEach(() => vi.useRealTimers());

test("a foe warns once for each attack it prepares", () => {
	let [game, scape] = [gameBelow(), ears()];
	let foe = meet(game, "wolf");
	scape.react(game, []);
	expect(heard).toEqual([]);

	foe.action = { kind: "windup", time: 0, aim: { x: 1, y: 0 } };
	scape.react(game, []);
	foe.action.time = 0.2;
	scape.react(game, []);
	expect(heard).toEqual(["wolf-signal"]);

	foe.action = { kind: "windup", time: 0, aim: { x: 1, y: 0 } };
	scape.react(game, []);
	expect(heard).toEqual(["wolf-signal", "wolf-signal"]);
});

test("a boss is heard out of breath once", () => {
	let [game, scape] = [gameBelow(), ears()];
	let boss = meet(game, "minotaur");
	scape.react(game, []);
	boss.action = { kind: "rest", time: 0, length: Infinity };
	scape.react(game, []);
	scape.react(game, []);
	expect(heard).toEqual(["minotaur-tired"]);
});

test.each([
	["poisoned", "poison"],
	["burning", "burn"],
	["slowed", "slow"],
] as const)("being %s is heard as it takes hold, and again once it was over", (ailment, name) => {
	let [game, scape] = [gameBelow(), ears()];
	for (let left of [0, 3, 2, 3, 0]) {
		game.hero[ailment] = left;
		scape.react(game, []);
	}
	expect(heard).toEqual([name]);

	game.hero[ailment] = 1;
	scape.react(game, []);
	expect(heard).toEqual([name, name]);
});

test("spikes are heard each time they rise, softer from afar", () => {
	let [game, scape] = [gameBelow(), ears()];
	game.room.world = { ...EMPTY, ground: ["....", ".^.."] };
	let clock = vi.spyOn(game, "clock", "get");
	for (let time = 0; time < SPIKES.every * 2; time += 0.1) {
		clock.mockReturnValue(time);
		scape.react(game, []);
	}
	expect(heard).toEqual(["spikes", "spikes"]);

	game.room.world = EMPTY;
	for (let time = 0; time < SPIKES.every * 2; time += 0.1) {
		clock.mockReturnValue(time);
		scape.react(game, []);
	}
	expect(heard).toHaveLength(2);
});

test("something to read unfolds once", () => {
	let [game, scape] = [gameBelow(), ears()];
	scape.react(game, []);
	game.encounter = { kind: "fragment", fragment: "legend-1" };
	scape.react(game, []);
	scape.react(game, []);
	expect(heard).toEqual(["letter"]);
});

test("the great door opens once the farewell is over", () => {
	let [game, scape] = [gameBelow(), ears()];
	scape.react(game, []);
	game.progress.world = { ...oldWorld(), story: { ...oldWorld().story, opened: 3 } };
	game.encounter = { kind: "scene", scene: "yielding" };
	scape.react(game, []);
	expect(heard).toEqual([]);

	game.encounter = { kind: "scene", scene: "opening" };
	scape.react(game, []);
	game.encounter = null;
	scape.react(game, []);
	expect(heard).toEqual(["great-door"]);
});

test("a playthrough that opens says nothing of what already was", () => {
	let [game, scape] = [gameBelow(), ears()];
	game.progress.world = { ...oldWorld(), story: { ...oldWorld().story, opened: 3 } };
	game.encounter = { kind: "fragment", fragment: "legend-1" };
	game.hero.poisoned = 3;
	scape.react(game, []);
	expect(heard).toEqual([]);
});

describe("magic", () => {
	/** Magic with some events and nothing in the air. */
	function craft(...events: SpellEvent[]): Spellcraft {
		return { events, field: { bolts: [], falls: [], storms: [], zones: [] }, known: ["meteor"] };
	}

	/** Something that happened to a spell at the character's feet. */
	function told(kind: SpellEvent["kind"]): SpellEvent {
		return { kind, spell: "meteor", x: 100, y: 100 };
	}

	test("a chant ends when it is cut short, and when its spell leaves", () => {
		let [game, scape] = [gameBelow(), ears()];
		scape.react(game, [], craft(told("chanting")));
		scape.react(game, [], craft(told("cancelled")));
		expect([heard, hushed]).toEqual([["chant"], ["chant"]]);

		scape.react(game, [], craft(told("chanting")));
		scape.react(game, [], craft(told("cast")));
		expect(heard).toEqual(["chant", "chant", "meteor-cast"]);
		expect(hushed).toHaveLength(2);
	});

	test("a spell in the air sounds again and again until it is over", () => {
		let [game, scape] = [gameBelow(), ears()];
		let magic = craft();
		let cast = { spell: "blizzard", power: 1, effects: new Set(), reached: new Set() } as const;
		let storm = { cast, time: 0, next: 0, turns: new Map<number, number>() };
		let flying = { ...magic, field: { ...magic.field, storms: [storm] } } as Spellcraft;
		scape.react(game, [], flying);
		scape.react(game, [], flying);
		expect(heard).toEqual(["blizzard-flight"]);

		vi.advanceTimersByTime(1200);
		scape.react(game, [], flying);
		expect(heard).toHaveLength(2);
		scape.react(game, [], magic);
		expect(hushed).toEqual(["blizzard-flight"]);
	});
});

describe("the sounds a place needs", () => {
	test("start with the weapon and this room's foes", () => {
		let game = gameBelow();
		meet(game, "wasp");
		let names = soundsFor(game);
		expect(names.indexOf("wasp-signal")).toBeLessThan(names.indexOf("door-seal"));
		expect(names.indexOf("finish-long-sword")).toBeLessThan(names.indexOf("wasp-signal"));
	});

	test("include whoever waits in the rest of the floor, before they are met", () => {
		let game = gameBelow();
		let foe = createFoe(1, "treant", { x: 100, y: 100 }, { strong: false });
		game.rooms.at(-1)!.foes = [foe];
		expect(soundsFor(game)).toContain("treant-attack");
	});

	test("include a boss with the ones it calls, and the great door on its floor", () => {
		let game = gameBelow();
		let last = game.rooms.at(-1)!;
		let post = { stratum: "forest", variant: false, x: 100, y: 100 } as const;
		last.world = { ...EMPTY, kind: "boss", boss: post };
		last.foes = [createFoe(1, "arachne", post, { floor: 14 })];
		expect(soundsFor(game)).toEqual(expect.arrayContaining(["arachne-roar", "spider-signal"]));
		expect(soundsFor(game)).not.toContain("great-door");
		last.world = { ...EMPTY, kind: "threshold" };
		expect(soundsFor(game)).toContain("great-door");
	});

	test("leave the foes behind in the town", () => {
		let game = gameBelow();
		meet(game, "wasp");
		game.place = "town";
		expect(soundsFor(game)).not.toContain("wasp-signal");
		expect(soundsFor(game)).toContain("level-up");
	});

	test("include the spells that are known", () => {
		expect(soundsFor(gameBelow(), ["shard"])).toEqual(
			expect.arrayContaining(["shard-cast", "shard-flight", "shard-impact", "chant", "no-mana"]),
		);
	});

	test("cover everything that a floor makes heard", () => {
		let game = gameBelow();
		let ready = new Set<SoundName>([...soundsFor(game), ...SOUND_NAMES]);
		let scape = ears();
		meet(game, "bat");
		let kinds = ["swing", "hit", "noticed", "looted", "unlocked", "step", "fell"] as const;
		scape.react(
			game,
			kinds.map((kind) => ({ kind, x: 130, y: 100 })),
		);
		expect(heard).toHaveLength(kinds.length);
		expect(heard.filter((name) => !ready.has(name))).toEqual([]);
	});
});

test.each([
	...[1, 16, 31, 46, 61, 76].map((floor) => [floor, null] as const),
	...(["caves", "forest", "ruins", "forge", "frozen"] as const).map((id) => [14, id] as const),
	[75, "forerunner"] as const,
])("a real fight on floor %d (%s) only makes heard what was ready", (floor, lair) => {
	let game = gameBelow();
	game.floor = floor;
	let world = { ...newWorld({ run: "one", seed: 7 }), squared: floor };
	game.rooms = createFloor(7, { cast: CAST, floor, world });
	let crowded = game.rooms.reduce((most, room) =>
		room.foes.length > most.foes.length ? room : most,
	);
	game.room.foes = crowded.foes;
	if (lair !== null) {
		let species = lair === "forerunner" ? lair : BOSS_OF[lair];
		game.room.foes = [createFoe(1, species, { x: 160, y: 100 }, { floor, strong: false })];
	}
	for (let foe of game.room.foes) foe.action = { kind: "hunt", time: 0 };
	let scape = ears();
	let missing = new Set<SoundName>();
	for (let step = 0; step < 60 * 20; step++) {
		game.hero.wounds = 0;
		let right = step % 40 < 5;
		game.step({ ...NO_CONTROLS, right, dodge: step % 200 === 199 });
		let ready = new Set<SoundName>([...soundsFor(game), ...SOUND_NAMES]);
		let before = heard.length;
		scape.react(game, game.takeEvents());
		for (let name of heard.slice(before)) if (!ready.has(name)) missing.add(name);
	}
	expect([...missing]).toEqual([]);
	expect(heard.some((name) => name.startsWith("swing"))).toBe(true);
	expect(new Set(heard).size).toBeGreaterThan(4);
});
