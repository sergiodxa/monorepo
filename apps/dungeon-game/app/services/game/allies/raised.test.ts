/**
 * Tests for the spell that raises the last foe beaten: whom it raises, what it does with nobody to raise, and
 * that every species fights with its own attacks, those added later included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { FoeSpecies, Vector } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { SPECIES } from "../foes/species";
import { learnSpell } from "../magic/progress";
import { SPELLBOOK } from "../magic/spells";

import type { Ally } from "./state";

import { ALLY_TIMES } from "./balance";
import { callAlly, dismissAll } from "./company";
import { canRise, formsOf } from "./forms";
import { createAlly, isAway, isOpenToHits, wholeOfAlly } from "./state";

/** Every species there is, and the ones that can rise. */
const NAMES = Object.keys(SPECIES) as FoeSpecies[];
const RISING = NAMES.filter(canRise);

/** Puts a raised foe in a fight, risen already. */
function raise(game: Game, species: FoeSpecies, at: Vector, level = 1): Ally {
	let ally = createAlly("raised", at, { species, level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** A character who knows the spell, with a foe to beat. */
function necromancer(species: FoeSpecies): Game {
	let game = createFight([species], { awake: true, at: { x: 160, y: 165 } });
	learnSpell(game.progress.magic, "raise-fallen");
	game.magic.mana = 1000;
	return game;
}

/** Holds the button of the spell through its chant, lets it go and answers what magic told. */
function cast(game: Game): string[] {
	run(game, SPELLBOOK["raise-fallen"].numbers.chant + 0.05, { controls: { spells: [true] } });
	run(game, 0.05);
	return game.takeSpellEvents().map(({ kind }) => kind);
}

describe("whom it raises", () => {
	test("the last foe beaten in the trip, whoever beat it", () => {
		let game = createFight(["wolf", "spider"], { awake: true });
		let [wolf, spider] = game.room.foes;
		expect(game.lastBeaten).toBeNull();
		wound(game, wolf!);
		expect(game.lastBeaten).toBe("wolf");
		wound(game, spider!);
		expect(game.lastBeaten).toBe("spider");
		callAlly(game, "raised", { x: 160, y: 120 }, { isWoven: false, level: 1 });
		expect(game.allies).toMatchObject([{ kind: "raised", species: "spider" }]);
		dismissAll(game);
		expect(game.lastBeaten).toBeNull();
	});

	test("casting it brings that foe", () => {
		let game = necromancer("wolf");
		wound(game, firstFoe(game));
		expect(cast(game)).toContain("cast");
		expect(game.allies).toMatchObject([{ kind: "raised", species: "wolf" }]);
	});

	test("with nobody to raise it keeps the mana, has no wait and says so", () => {
		let game = necromancer("wolf");
		game.room.foes = [];
		let told = cast(game);
		expect(told).toContain("no-fallen");
		expect(told).not.toContain("chanting");
		expect(told).not.toContain("cast");
		expect(game.magic.mana).toBeGreaterThanOrEqual(game.magicStats.mana);
		expect(game.magic.status(0)!.cooling).toBe(0);
		expect(game.allies).toEqual([]);
	});

	test("never a boss, one of those there is a single one of or one that never attacks", () => {
		for (let species of NAMES) {
			let isArmed = SPECIES[species].power > 0;
			if (isBoss(species) || isLone(species) || !isArmed)
				expect(canRise(species), species).toBe(false);
			else expect(canRise(species), species).toBe(true);
		}
	});

	test("a champion rises without what it had on top of its species", () => {
		let game = createFight(["wolf"], { awake: true });
		let foe = firstFoe(game);
		foe.strong = true;
		foe.traits = ["burst"];
		wound(game, foe);
		while (game.room.foes.length > 0) wound(game, firstFoe(game));
		callAlly(game, "raised", { x: 160, y: 120 }, { isWoven: false, level: 1 });
		let plain = createAlly("raised", { x: 0, y: 0 }, { species: "wolf" });
		expect(wholeOfAlly(game, game.allies[0]!)).toBe(wholeOfAlly(game, plain));
	});
});

describe("how it fights", () => {
	test.each(RISING)("a raised %s hurts a foe with its own attacks", (species) => {
		let game = createFight(["guard"], { awake: true, at: { x: 40, y: 200 } });
		let ally = raise(game, species, { x: 160, y: 150 });
		let foe = firstFoe(game);
		let moves = new Set<string | undefined>();
		let before = foe.armor.condition + foe.life + (foe.shield ?? 0);
		let left = () => foe.armor.condition + foe.life + (foe.shield ?? 0);
		run(game, 14, {
			until: () => {
				Object.assign(foe, { x: 160, y: 100, facing: "up", stamina: 100 });
				foe.action = { kind: "rest", time: 0, length: 100 };
				Object.assign(ally, { life: 1 });
				if (ally.action.kind === "windup") moves.add(ally.form.move);
				return left() < before;
			},
		});
		expect(left()).toBeLessThan(before);
		let own = SPECIES[species].moves.map(({ id }) => id as string);
		expect(own).toEqual(expect.arrayContaining([...moves]));
		expect(moves.size).toBeGreaterThan(0);
	});

	test("it brings nobody else, whatever its species could call", () => {
		for (let species of RISING) {
			let calls = SPECIES[species].moves.filter(({ kind }) => kind === "call");
			let used = formsOf(species).map(({ move }) => move);
			for (let { id } of calls) expect(used).not.toContain(id);
		}
	});

	test("one with a shield stops part of what comes from the front", () => {
		expect(formsOf("guard")[0]!.guards.front).toBeLessThan(1);
		expect(formsOf("wolf")[0]!.guards.front).toBe(1);
	});

	test("one that poisons still does", () => {
		let game = createFight(["skeleton"], { awake: true, at: { x: 40, y: 200 } });
		raise(game, "wasp", { x: 160, y: 140 });
		let foe = firstFoe(game);
		run(game, 10, {
			until: () => {
				if (foe.poisoned > 0) return true;
				Object.assign(foe, { x: 160, y: 100 });
				foe.action = { kind: "rest", time: 0, length: 100 };
				return false;
			},
		});
		expect(foe.poisoned).toBeGreaterThan(0);
	});

	test("one that dives is out of reach until it comes up under its foe", () => {
		let game = createFight(["skeleton"], { awake: true, at: { x: 40, y: 200 } });
		let ally = raise(game, "eel", { x: 160, y: 165 });
		let foe = firstFoe(game);
		let still = () => {
			Object.assign(foe, { x: 160, y: 100 });
			foe.action = { kind: "rest", time: 0, length: 100 };
		};
		run(game, 10, {
			until: () => {
				still();
				return isAway(ally);
			},
		});
		expect(isAway(ally)).toBe(true);
		expect(isOpenToHits(ally)).toBe(false);
		run(game, 3, {
			until: () => {
				still();
				return !isAway(ally);
			},
		});
		expect(Math.hypot(ally.x - 160, ally.y - 100)).toBeLessThan(24);
	});

	test("it explodes as it falls once its spell has learned to", () => {
		let fallAt = (level: number) => {
			let game = createFight(["skeleton"], { awake: true, at: { x: 40, y: 200 } });
			learnSpell(game.progress.magic, "raise-fallen");
			let ally = raise(game, "wolf", { x: 160, y: 120 }, level);
			ally.life = 1e-6;
			Object.assign(ally.action, { kind: "rest" });
			let foe = firstFoe(game);
			Object.assign(foe, { x: 160, y: 104 });
			return run(game, ALLY_TIMES.rise + 4);
		};
		expect(fallAt(20)).toContain("ally-slam");
		expect(fallAt(1)).not.toContain("ally-slam");
	});
});
