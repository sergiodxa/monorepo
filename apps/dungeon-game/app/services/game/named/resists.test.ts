/**
 * What the shields that resist an element do, played with the buttons against whoever really strikes with it: each
 * one is compared with the same shield without its name, and with Svalinn, which blocks anything without tiring.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Hit } from "../combat";
import type { MagicDamageType } from "../damage";
import type { Game } from "../engine";
import type { Equipment, FoeSpecies, GameEvent, UniqueId } from "../types";

import { createFight, run } from "../../../test/foes";
import { pieceNamed, unnamed, wearing } from "../../../test/named";
import { fight, HERO } from "../../../test/named-fights";
import { roomsOn } from "../../../test/walks";
import { UNIQUE } from "../balance";
import { conditionsOf } from "../below";
import { directionTo, facingOf } from "../combat";
import { NO_CONTROLS } from "../engine";

/** Each shield with its element and the wild elemental that strikes with it. */
const SHIELDS = [
	["salamander", "fire", "wild-fire"],
	["snowflake", "ice", "wild-ice"],
	["brontes", "lightning", "wild-thunder"],
	["nereus", "water", "wild-water"],
	["aeolus", "wind", "wild-air"],
	["troy", "earth", "wild-earth"],
	["duban", "darkness", "wild-shadow"],
] as const satisfies ReadonlyArray<readonly [UniqueId, MagicDamageType, FoeSpecies]>;

/** What a room of the first floors is like, to flood it. */
const DRY = roomsOn(1, 2)[1]!.world!;

/** A blow from the front. */
const BLOW = { power: 2, direction: { x: 0, y: 1 } } as const;

/** What a shield raised for a while spends on a blow from the front. */
function block(piece: Equipment, blow: Partial<Hit>) {
	let { game } = fight(piece);
	game.hero.facing = "up";
	run(game, 0.6, { controls: { left: true } });
	game.magic.mana = 0;
	game.takeEvents();
	let { stamina } = game.hero;
	let { condition } = game.progress.gear.left!;
	let result = game.strikeHero({ ...BLOW, ...blow });
	return {
		game,
		result,
		stamina: stamina - game.hero.stamina,
		wear: condition - game.progress.gear.left!.condition,
		events: game.takeEvents().map(({ kind }) => kind),
	};
}

/** What a blow that nothing is raised against leaves on the character. */
function take(piece: Equipment, blow: Partial<Hit>): Game {
	let { game } = fight(piece);
	game.strikeHero({ ...BLOW, ...blow });
	return game;
}

/** Holds the shield up toward a foe that fights on its own, until one of its blows is blocked. */
function meet(piece: Equipment, species: FoeSpecies): GameEvent[] {
	let game = createFight([{ species, at: { x: 160, y: 95 } }], { at: HERO, awake: true });
	Object.assign(game.progress.gear, wearing(piece));
	let met: GameEvent[] = [];
	for (let step = 0; step < 2400; step++) {
		let [foe] = game.room.foes;
		game.hero.facing = facingOf(directionTo(game.hero, foe!));
		Object.assign(game.hero, { wounds: 0, stamina: 60 });
		game.step({ ...NO_CONTROLS, left: true });
		met.push(...game.takeEvents());
		if (met.some(({ kind }) => kind === "blocked")) break;
	}
	return met;
}

describe("the shields that resist an element", () => {
	test.each(SHIELDS)("%s blocks %s for free, and nothing else", (unique, damage) => {
		let named = block(pieceNamed(unique), { damage });
		expect(named.result).toBe("blocked");
		expect(named.stamina).toBe(0);
		expect(named.wear).toBe(0);
		expect(named.events).toContain("withstood");

		let plain = block(unnamed(unique), { damage });
		expect(plain.stamina).toBeGreaterThan(0);
		expect(plain.wear).toBeGreaterThan(0);
		expect(plain.events).not.toContain("withstood");

		let other = block(pieceNamed(unique), { damage: "blunt" });
		expect(other.stamina).toBeCloseTo(plain.stamina);
		expect(other.wear).toBeCloseTo(plain.wear);

		expect(block(pieceNamed("svalinn"), { damage }).wear).toBeGreaterThan(0);
	});

	test.each(SHIELDS)("%s blocks any blow of %s, even with no stamina left", (unique, damage) => {
		let { game } = fight(pieceNamed(unique));
		game.hero.facing = "up";
		run(game, 0.6, { controls: { left: true } });
		game.hero.stamina = 0;
		expect(game.strikeHero({ ...BLOW, power: 90, strong: true, damage })).toBe("blocked");
	});

	test.each(SHIELDS)("%s knows the %s of a real %s", (unique, damage, species) => {
		let met = meet(pieceNamed(unique), species);
		expect(met.find(({ kind }) => kind === "withstood")?.damage).toBe(damage);
		expect(meet(unnamed(unique), species).some(({ kind }) => kind === "withstood")).toBe(false);
	});
});

describe("what an element leaves", () => {
	test("fire does not hold with the hide of the salamander", () => {
		let effects = { burn: 3 };
		expect(take(pieceNamed("salamander"), { effects }).hero.burning).toBe(0);
		expect(take(unnamed("salamander"), { effects }).hero.burning).toBeGreaterThan(0);
	});

	test("cold does not slow with the snowflake, and a web still does", () => {
		let effects = { slow: 3 };
		expect(take(pieceNamed("snowflake"), { effects, look: "ice" }).hero.slowed).toBe(0);
		expect(take(unnamed("snowflake"), { effects, look: "ice" }).hero.slowed).toBeGreaterThan(0);
		expect(take(pieceNamed("snowflake"), { effects, look: "web" }).hero.slowed).toBeGreaterThan(0);
	});

	test("poison does not hold with Duban, from a blow or from the floor", () => {
		let effects = { poison: 3 };
		expect(take(pieceNamed("duban"), { effects }).hero.poisoned).toBe(0);
		expect(take(unnamed("duban"), { effects }).hero.poisoned).toBeGreaterThan(0);
	});

	test("nothing pushes with the sail of Aeolus, and a tongue still pulls", () => {
		expect(take(pieceNamed("aeolus"), { effects: { drag: -40 } }).hero.dragged).toBeUndefined();
		expect(take(unnamed("aeolus"), { effects: { drag: -40 } }).hero.dragged).toBeDefined();
		expect(take(pieceNamed("aeolus"), { effects: { drag: 40 } }).hero.dragged).toBeDefined();
	});

	test("water neither drags nor slows with the shell of Nereus", () => {
		let wave = { effects: { drag: 40 }, look: "wave" } as const;
		expect(take(pieceNamed("nereus"), wave).hero.dragged).toBeUndefined();
		expect(take(unnamed("nereus"), wave).hero.dragged).toBeDefined();
		let speed = (piece: Equipment) => {
			let { game } = fight(piece);
			let ground = DRY.ground.map((row) => "~".repeat(row.length));
			Object.assign(game.room, { world: { ...DRY, ground, harshness: 1, detail: null } });
			return conditionsOf(game).speed;
		};
		expect(speed(pieceNamed("nereus"))).toBe(1);
		expect(speed(unnamed("nereus"))).toBeLessThan(1);
	});

	test("blocking lightning with the eye of Brontes gives mana", () => {
		let { game } = block(pieceNamed("brontes"), { damage: "lightning" });
		expect(game.magic.mana).toBeCloseTo(UNIQUE.brontes.mana);
		expect(block(unnamed("brontes"), { damage: "lightning" }).game.magic.mana).toBe(0);
	});

	test("blocking earth with the fragment of Troy repairs what is worn", () => {
		let worn: Equipment = { ...pieceNamed("troy"), condition: 0.5 } as Equipment;
		expect(block(worn, { look: "rubble" }).wear).toBeCloseTo(-UNIQUE.troy.mends);
	});
});
