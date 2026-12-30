/**
 * Tests for allies of different branches side by side, and beside what the spells of other branches do: who
 * can come at once, how each takes an order, whom foes turn to, and what lights the character's weapon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { SpellEffect } from "../magic/spells";
import type { FoeSpecies, Vector } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";
import { mindOf } from "../foes/mind";
import { SPECIES } from "../foes/species";
import { plainWeapon } from "../gear";
import { bestow, isEnchanted } from "../magic/boons";
import { SPELLBOOK } from "../magic/spells";

import type { AllyKind } from "./kinds/index";
import type { Ally, Teammate } from "./state";

import { ALLY_TIMES } from "./balance";
import { callAlly } from "./company";
import { canRise } from "./forms";
import { ALLIES, ALLY_KINDS } from "./kinds/index";
import { createAlly, isAlly, quarryOf } from "./state";

/** The allies that fight, which leaves out the one that only stands. */
const FIGHTERS = ALLY_KINDS.filter(
	(kind) => createAlly(kind, { x: 0, y: 0 }).form.isStill !== true,
);

/** The species that can rise. */
const RISING = (Object.keys(SPECIES) as FoeSpecies[]).filter(canRise);

/** A fight whose character knows the spells of some allies, with mana for all of them. */
function fight(kinds: ReadonlyArray<AllyKind>, foes: ReadonlyArray<Fighter>, awake = true): Game {
	let game = createFight(foes, { awake });
	game.progress.magic.slots = kinds.map((kind) => ({
		spell: ALLIES[kind].spell,
		level: 1,
		uses: 0,
	}));
	game.progress.attributes.magic = 80;
	game.lastBeaten = "wolf";
	refill(game);
	return game;
}

/** Gives the character mana for any spell. */
function refill(game: Game): void {
	game.magic.rest({ ...game.magicStats, mana: 1000 });
}

/** Casts the spell of a button through its chant, and waits for whoever it calls to rise. */
function cast(game: Game, slot: number): void {
	let { spell } = game.progress.magic.slots[slot]!;
	let spells = game.progress.magic.slots.map((_, index) => index === slot);
	refill(game);
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells } });
	run(game, ALLY_TIMES.rise + 0.1);
}

/** The kinds of the allies in the room, in the order they came. */
function kindsOf(game: Game): Teammate["kind"][] {
	return game.allies.map(({ kind }) => kind);
}

/** Raises a foe that was beaten, risen already. */
function raise(game: Game, species: FoeSpecies, at: Vector): Ally {
	let ally = createAlly("raised", at, { species, level: 1 });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** Has a spell confuse a foe for a while, as whoever stands in its place. */
function confuse(game: Game): void {
	for (let foe of game.room.foes) {
		mindOf(foe).confused = {
			left: 5,
			at: null,
			blows: { power: 0.2, bite: 0.05, spell: "confusion" },
			dizzy: 0,
		};
	}
}

describe("who comes at once", () => {
	test.each(["decoy", "double", "living-armor"] as const)(
		"the %s stands beside any other",
		(kind) => {
			for (let other of ALLY_KINDS) {
				if (other === kind) continue;
				let game = fight([other, kind], []);
				cast(game, 0);
				cast(game, 1);
				expect(kindsOf(game)).toEqual([other, kind]);
			}
		},
	);

	test.each(ALLY_KINDS)("three spells bring the %s and the two after it", (kind) => {
		let first = ALLY_KINDS.indexOf(kind);
		let three = [0, 1, 2].map((next) => ALLY_KINDS[(first + next) % ALLY_KINDS.length]!);
		let game = fight(three, []);
		for (let slot = 0; slot < 3; slot++) cast(game, slot);
		expect(kindsOf(game)).toEqual(three);
	});
});

describe("an order", () => {
	/** Gives the order of the first button and answers whether the ally hits the only foe, far away. */
	function isObeyed(game: Game, ally: Ally): boolean {
		let foe = firstFoe(game);
		run(game, 0.05, { controls: { spells: [true] } });
		run(game, 0.05);
		expect(ally.order?.foe).toBe(foe);
		run(game, 15, {
			until: () => {
				game.leftAlone = 0;
				return ally.met.has(foe);
			},
		});
		return ally.met.has(foe);
	}

	/** A foe that has noticed nobody, across the room from the character. */
	const FAR: Fighter = { species: "skeleton", at: { x: 60, y: 90 } };

	test.each(FIGHTERS)("takes the %s to a foe across the room", (kind) => {
		let game = fight([kind], [FAR]);
		keepStill(game);
		let ally = joinAlly(game, kind, { x: 200, y: 165 });
		expect(isObeyed(game, ally)).toBe(true);
	});

	test("each button sends its own elemental, with the others left where they were", () => {
		let kinds = ["fire-elemental", "ice-elemental", "thunder-elemental"] as const;
		for (let slot = 0; slot < 3; slot++) {
			let game = fight(kinds, [FAR]);
			keepStill(game);
			for (let [index, kind] of kinds.entries())
				joinAlly(game, kind, { x: 120 + index * 40, y: 165 });
			run(game, 0.05, { controls: { spells: kinds.map((_, index) => index === slot) } });
			run(game, 0.05);
			let sent = game.allies.map(({ order }) => order?.foe === firstFoe(game));
			expect(sent).toEqual(kinds.map((_, index) => index === slot));
		}
	});

	test.each(RISING)("takes a raised %s to a foe across the room", (species) => {
		let game = fight(["raised"], [FAR]);
		keepStill(game);
		expect(isObeyed(game, raise(game, species, { x: 200, y: 165 }))).toBe(true);
	});
});

describe("a confused foe", () => {
	/** Two foes beside an ally, both confused. */
	function pair(join: (game: Game) => Ally): { ally: Ally; game: Game } {
		let foes = [150, 172].map((x) => ({ species: "skeleton" as const, at: { x, y: 95 } }));
		let game = createFight(foes, { awake: true });
		for (let foe of game.room.foes) foe.life = 1000;
		let ally = join(game);
		confuse(game);
		return { ally, game };
	}

	test.each([
		["an ally", (game: Game) => joinAlly(game, "warrior", { x: 161, y: 112 })],
		["a raised foe", (game: Game) => raise(game, "skeleton", { x: 161, y: 112 })],
	] as const)("goes for the other foes rather than for %s, which still fights it", (_, join) => {
		let { ally, game } = pair(join);
		let told = run(game, 3, {
			until: () => {
				game.hero.safe = 1;
				for (let foe of game.room.foes) expect(isAlly(quarryOf(game, foe))).toBe(false);
				return game.room.foes.some((foe) => ally.met.has(foe));
			},
		});
		expect(told).toContain("ally-swing");
		expect(game.room.foes.some((foe) => ally.met.has(foe))).toBe(true);
	});

	test("goes for the ally again once it comes round", () => {
		let { ally, game } = pair((one) => joinAlly(one, "golem", { x: 161, y: 112 }));
		run(game, 7.5, {
			until: () => {
				game.hero.safe = 1;
				return false;
			},
		});
		for (let foe of game.room.foes) expect(quarryOf(game, foe)).toBe(ally);
	});
});

describe("an invisible character", () => {
	/** A foe between a character it cannot see, much nearer, and an ally. */
	function unseen(kind: AllyKind): { ally: Ally; game: Game } {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 130 } }], { awake: true });
		firstFoe(game).life = 1000;
		let ally = joinAlly(game, kind, { x: 160, y: 60 });
		game.hero.veil = {
			left: 6,
			length: 6,
			cast: 0,
			spell: "invisibility",
			power: 1,
			bite: 0,
			stun: 0,
			bursts: false,
			hasFooled: false,
		};
		return { ally, game };
	}

	test.each(ALLY_KINDS.filter((kind) => ALLIES[kind].stalks === undefined))(
		"leaves the foes to the %s, however far it is",
		(kind) => {
			let { ally, game } = unseen(kind);
			run(game, 0.5);
			expect(quarryOf(game, firstFoe(game))).toBe(ally);
			let wounds = game.hero.wounds;
			run(game, 4);
			expect(game.hero).toMatchObject({ wounds });
			expect(game.hero.veil).toBeTruthy();
		},
	);

	test("leaves nobody to go for with a shadow, which goes unseen as well", () => {
		let { ally, game } = unseen("shadow");
		run(game, 0.3);
		expect(quarryOf(game, firstFoe(game))).not.toBe(ally);
		run(game, 4);
		expect(game.hero.wounds).toBe(0);
	});
});

describe("an enchanted weapon", () => {
	/** The life a foe loses to the first blow of a double, with the character's weapon lit or not. */
	function blowOfDouble(isLit: boolean): number {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 90 } }], { awake: true });
		game.progress.gear.right = plainWeapon("held", "steel", "long-sword");
		keepStill(game);
		let double = joinAlly(game, "double", { x: 160, y: 112 });
		if (isLit) {
			bestow(game.hero, {
				spell: "enchanted-edge",
				effects: new Set<SpellEffect>(),
				length: 30,
				uses: Infinity,
				power: 2,
			});
			expect(isEnchanted(game.hero)).toBe(true);
		}
		let foe = firstFoe(game);
		run(game, 6, { until: () => double.met.has(foe) });
		return 1000 - foe.life;
	}

	test("is the character's alone: their double hits as hard as without it", () => {
		expect(blowOfDouble(false)).toBeGreaterThan(0);
		expect(blowOfDouble(true)).toBeCloseTo(blowOfDouble(false));
	});
});

test("the last foe beaten rises beside the double and the living armor, and all three fight", () => {
	let foes = [{ species: "wolf" as const }, { species: "guard" as const, at: { x: 160, y: 80 } }];
	let game = fight(["raised", "double", "living-armor"], foes);
	wound(game, firstFoe(game));
	let guard = firstFoe(game);
	keepStill(game);
	for (let kind of ["raised", "double", "living-armor"] as const)
		callAlly(game, kind, { x: 160, y: 130 }, { isWoven: false, level: 1 });
	expect(game.allies[0]).toMatchObject({ kind: "raised", species: "wolf" });
	run(game, 12, {
		until: () => {
			game.leftAlone = 0;
			return game.allies.every(({ met }) => met.has(guard));
		},
	});
	expect(game.allies.map(({ met }) => met.has(guard))).toEqual([true, true, true]);
});
