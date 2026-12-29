/**
 * Each event sounds like who caused it: the weapon in hand, the foe that attacks, the ground that is
 * stepped on. What is far away is softer, and a boss is always heard whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Game } from "~/app/services/game/engine";
import type { Foe, FoeSpecies, GameEvent, Hero, Item, Rarity } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { ALLIES, ALLY_KINDS } from "~/app/services/game/allies/kinds/index";
import { createFloor, createFoe } from "~/app/services/game/floor";
import { plainWeapon } from "~/app/services/game/gear";
import { RARITIES, SPECIES, WEAPON_KINDS } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";

import { nearness, soundOf } from "./event-sounds";
import { attackOf, shotOf, soundsOfSpecies, soundsOfWeapon, warningOf } from "./sound-voices";
import { SOUND_NAMES, SOUND_SETS } from "./sounds";

/** Every sound there is. */
const ALL = new Set<string>([...SOUND_NAMES, ...Object.values(SOUND_SETS).flat()]);

/** A game on a floor with the character in the middle of an empty room. */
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

/** Puts a foe in the middle of an attack, some pixels to the right of the character. */
function attacker(game: Game, species: FoeSpecies, away = 30): Foe {
	let foe = createFoe(1, species, { x: 100 + away, y: 100 }, { strong: false });
	foe.action = { kind: "charge", time: 0, aim: { x: -1, y: 0 }, struck: false };
	game.room.foes.push(foe);
	return foe;
}

/** The character in the middle of a hit. */
function swinging(weapon: (Hero["action"] & { kind: "swing" })["weapon"], step = 0) {
	return {
		kind: "swing",
		time: 0,
		step,
		struck: new Set<number>(),
		hand: "right",
		weapon,
		isHeavy: false,
	} as const;
}

/** The name of the sound of an event. */
function nameOf(event: GameEvent, game: Game): string | undefined {
	return soundOf(event, game)?.[0];
}

test("a god is heard the same with something to write and with only something to say", () => {
	let game = startGame(1);
	let [written, said] = (["prayed", "heard"] as const).map((kind) =>
		nameOf({ kind, x: 0, y: 0 }, game),
	);

	expect(written).toBe("prayer");
	expect(said).toBe(written);
});

test("every weapon and every species only asks for sounds that exist", () => {
	let names = [
		...WEAPON_KINDS.flatMap(soundsOfWeapon),
		...soundsOfWeapon("fists"),
		...SPECIES.flatMap(soundsOfSpecies),
	];
	expect(names.filter((name) => !ALL.has(name))).toEqual([]);
});

test("every sound made for a foe is used by some species", () => {
	let used = new Set(SPECIES.flatMap(soundsOfSpecies));
	let made = [...SOUND_SETS.foes, ...SOUND_SETS.bosses];
	expect(made.filter((name) => !used.has(name))).toEqual([]);
});

describe("the character's weapon", () => {
	test("cuts the air and reaches a foe with its own sound", () => {
		let game = gameBelow();
		game.hero.action = swinging("hammer");
		expect(nameOf({ kind: "swing", x: 100, y: 100 }, game)).toBe("swing-hammer");
		expect(nameOf({ kind: "hit", x: 120, y: 100 }, game)).toBe("hit-hammer");
	});

	test("ends its chain with a deeper hit", () => {
		let game = gameBelow();
		game.hero.action = swinging("long-sword", 0);
		expect(nameOf({ kind: "hit", x: 120, y: 100 }, game)).toBe("hit");
		game.hero.action = swinging("long-sword", 2);
		expect(nameOf({ kind: "hit", x: 120, y: 100 }, game)).toBe("finish-long-sword");
	});

	test("is told from the foe that attacks beside it", () => {
		let game = gameBelow();
		attacker(game, "wolf", 18);
		game.hero.action = swinging("spear");
		expect(nameOf({ kind: "swing", x: 100, y: 100 }, game)).toBe("swing-spear");
		expect(nameOf({ kind: "swing", x: 118, y: 100 }, game)).toBe("wolf-attack");
	});

	test("whirls and lets go with its own sound, and its shot lands with it once the hand is still", () => {
		let game = gameBelow();
		let charge = { kind: "charge", time: 0, hand: "right", isHeavy: false } as const;
		let heard = (["bow", "sling", "chakram"] as const).map((weapon) => {
			game.progress.gear.right = plainWeapon("own", "iron", weapon);
			game.hero.action = { ...charge, weapon };
			let drawn = nameOf({ kind: "drawn", x: 100, y: 100 }, game);
			game.hero.action = swinging(weapon);
			let loosed = nameOf({ kind: "loosed", x: 100, y: 100 }, game);
			game.hero.action = { kind: "free" };
			return [drawn, loosed, nameOf({ kind: "hit", x: 150, y: 100 }, game)];
		});
		expect(heard).toEqual([
			["bow-draw", "bow-release", "bow-hit"],
			["sling-whirl", "swing-sling", "hit-sling"],
			["chakram-ready", "swing-chakram", "hit-chakram"],
		]);
	});

	test("keeps the whole circle for the long sword", () => {
		let game = gameBelow();
		let spin = { kind: "spin", time: 0, struck: new Set<number>(), hand: "right" } as const;
		game.hero.action = { ...spin, weapon: "long-sword" };
		expect(nameOf({ kind: "spin", x: 100, y: 100 }, game)).toBe("spin");
		game.hero.action = { ...spin, weapon: "dagger" };
		expect(nameOf({ kind: "spin", x: 100, y: 100 }, game)).toBe("swing-dagger");
	});
});

describe("a foe", () => {
	test.each([
		["bat", "flap"],
		["skeleton", "swing"],
		["ice-wolf", "wolf-attack"],
		["jelly", "eel-attack"],
		["minotaur", "golem-attack"],
	] as const)("%s attacks with %s", (species, name) => {
		let game = gameBelow();
		attacker(game, species);
		expect(nameOf({ kind: "swing", x: 130, y: 100 }, game)).toBe(name);
	});

	test.each([
		["archer", "shot"],
		["goblin-archer", "shot"],
		["siren", "siren-attack"],
		["turret", "golem-attack"],
	] as const)("%s shoots with %s", (species, name) => {
		expect(shotOf(species)).toBe(name);
		let game = gameBelow();
		attacker(game, species);
		expect(nameOf({ kind: "shot", x: 130, y: 100 }, game)).toBe(name);
	});

	test("without a voice gives no warning, and still attacks aloud", () => {
		expect(warningOf("skeleton")).toBeNull();
		expect(attackOf("skeleton")).toBe("swing");
	});

	test("that is a boss roars when it notices, and again in each phase", () => {
		let game = gameBelow();
		attacker(game, "fenrir");
		let species = "fenrir" as const;
		expect(nameOf({ kind: "noticed", x: 130, y: 100, species }, game)).toBe("fenrir-roar");
		expect(nameOf({ kind: "roared", x: 130, y: 100 }, game)).toBe("fenrir-phase");
	});

	test("is softer the farther it is, down to a floor, unless it is a boss", () => {
		let hero = { x: 0, y: 0 };
		expect(nearness(hero, { x: 60, y: 0 })).toBe(1);
		expect(nearness(hero, { x: 150, y: 0 })).toBeLessThan(1);
		expect(nearness(hero, { x: 900, y: 0 })).toBeCloseTo(0.25);

		let game = gameBelow();
		attacker(game, "wolf", 250);
		let far = soundOf({ kind: "noticed", x: 350, y: 100 }, game)!;
		expect(far[1]).toBeLessThan(0.5);
		let boss = { kind: "fell", x: 350, y: 100, species: "talos" } as const;
		expect(soundOf(boss, game)).toEqual(["talos-fall", 0.8]);
		expect(nameOf({ ...boss, species: "wolf" }, game)).toBe("fall");
	});
});

test.each(RARITIES)("loot of rarity %s sounds as solemn as it is", (rarity) => {
	let shared: Partial<Record<Rarity, string>> = { trophy: "legendary", set: "mythic" };
	let item: Item = {
		id: "one",
		type: "accessory",
		shape: "ring",
		rarity,
		level: 1,
		properties: [],
		unique: null,
	};
	expect(nameOf({ kind: "looted", x: 100, y: 100, item }, gameBelow())).toBe(
		`loot-${shared[rarity] ?? rarity}`,
	);
});

test("a step in the water of a floor splashes", () => {
	let game = gameBelow();
	expect(nameOf({ kind: "step", x: 20, y: 20 }, game)).toBe("step");
	game.room.world = { ...EMPTY, ground: ["..", ".~"] };
	expect(nameOf({ kind: "step", x: 20, y: 20 }, game)).toBe("step-water");
});

/** What a room of the world has when nothing is in it. */
const EMPTY: RoomWorld = {
	kind: "combat",
	stratum: "ruins",
	rules: [],
	style: "ruins",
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

test.each(ALLY_KINDS)("the %s sounds like the spell that called it", (ally) => {
	let game = gameBelow();
	for (let kind of ["ally-sent", "ally-ready", "ally-swing", "ally-cast", "ally-dart"] as const) {
		let name = nameOf({ kind, ally, x: 100, y: 100 }, game);
		expect(name).toContain(ALLIES[ally].spell);
		expect(ALL).toContain(name);
	}
});

test("an animal goes away among leaves, and a skeleton falls apart", () => {
	let game = gameBelow();
	let fallen = (ally: AllyKind) => nameOf({ kind: "ally-fell", ally, x: 100, y: 100 }, game);
	for (let ally of ["wolf", "hawk", "bear", "stag"] as const) {
		expect(fallen(ally)).toBe("nature-falls");
		expect(ALL).toContain("nature-falls");
	}
	expect(fallen("warrior")).toBe("shatter");
});
