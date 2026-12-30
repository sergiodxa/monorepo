/**
 * Checks what each species is weak to and resists: every foe has a way in on every floor, depth reveals
 * what the tables say, no god starts without an answer to a boss, and hits, fire and poison follow it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../test/arena";

import type { DamageType } from "./damage";
import type { Trait } from "./foes/traits";
import type { Foe, FoeSpecies, GodId } from "./types";

import { WEAKNESS } from "./balance";
import { damageOfSpell, MAGIC_DAMAGE_TYPES, WEAPON_DAMAGE } from "./damage";
import { isBoss } from "./foes/bosses";
import { createFoe } from "./foes/create";
import { isHomeless, isLone } from "./foes/guardian";
import { SPECIES as STATS } from "./foes/species";
import { GIFTS } from "./gifts";
import { isKing } from "./kings/kinds";
import { hurt } from "./strikes";
import { isHead } from "./tiamat/kinds";
import { GODS, SPECIES } from "./types";
import {
	factorOf,
	findOut,
	NATURES,
	noFindings,
	resistanceAt,
	shownOn,
	tierOf,
	verdictOf,
} from "./weaknesses";
import { STRATA } from "./world/types";

/** The floors down to the last one of the story, and some of the Abyss. */
const FLOORS = Array.from({ length: 100 }, (_, index) => index + 1);

const AHEAD = { x: 1, y: 0 };
const BOSSES = SPECIES.filter(isBoss);

/** Every type of damage a god starts with. */
function kitOf(god: GodId): DamageType[] {
	let { left, right, spells } = GIFTS[god];
	let held = [right, left].flatMap((item) =>
		item?.type === "weapon" ? [WEAPON_DAMAGE[item.weapon]] : [],
	);
	return [...held, ...spells.map(damageOfSpell)];
}

/** A foe on the floor below in the character's way, which outlasts anything. */
function target(species: FoeSpecies, traits?: Trait[]): Foe {
	let foe = sturdy(dummy(1, 14, 0, species));
	foe.armor = { protection: 0, condition: 0 };
	return traits === undefined ? foe : Object.assign(foe, { traits });
}

/** The life a hit of a type takes from a species on a floor, with no armor in the way. */
function lost(species: FoeSpecies, damage: DamageType, floor: number, traits?: Trait[]): number {
	let foe = target(species, traits);
	let game = arena({ right: weapon("short-sword") }, [foe]);
	game.floor = floor;
	hurt(game, foe, { damage, power: 5, direction: AHEAD }, 0, { bite: 1 });
	return 999 - foe.life;
}

describe("what a species is", () => {
	test("every species is weak to something it neither resists nor is immune to", () => {
		for (let species of SPECIES) {
			let { immune, resists, weak } = NATURES[species];
			let types = [weak, ...resists, ...(immune === undefined ? [] : [immune])];
			expect(new Set(types).size, species).toBe(types.length);
		}
	});

	test("every foe has a weakness on every floor, whatever it is there", () => {
		for (let floor of FLOORS) {
			for (let species of SPECIES) {
				let plain = createFoe(1, species, CENTER, { floor });
				let champion = createFoe(1, species, CENTER, { floor, traits: ["frenzy"] });
				for (let foe of [plain, champion]) {
					expect(verdictOf(foe, NATURES[species].weak, floor)).toBe("weak");
				}
			}
		}
	});

	test("energy is worth the same against every foe on every floor, champions too", () => {
		for (let floor of FLOORS) {
			for (let species of SPECIES) {
				for (let traits of [[], ["frenzy"]] satisfies Trait[][]) {
					let foe = createFoe(1, species, CENTER, { floor, traits });
					expect(verdictOf(foe, "energy", floor), species).toBeNull();
				}
			}
		}
	});

	test("only bosses are immune, and those met alone resist nothing but magic", () => {
		for (let species of SPECIES) {
			let { immune, resists } = NATURES[species];
			if (!isKing(species) && !isHead(species))
				expect(immune !== undefined, species).toBe(isBoss(species));
			if (!isBoss(species) && !isLone(species)) continue;
			if (immune !== undefined) expect(MAGIC_DAMAGE_TYPES).toContain(immune);
			for (let type of resists) expect(MAGIC_DAMAGE_TYPES).toContain(type);
		}
	});

	test("whatever god the character has, something they start with hurts each boss whole", () => {
		for (let floor of FLOORS) {
			for (let boss of BOSSES) {
				let foe = createFoe(1, boss, CENTER, { floor });
				for (let god of GODS) {
					let whole = kitOf(god).filter((type) => {
						let verdict = verdictOf(foe, type, floor);
						return verdict === null || verdict === "weak";
					});
					expect(whole.length, `${god} against ${boss} on ${floor}`).toBeGreaterThan(0);
				}
			}
		}
	});

	test("in no stratum do most of the species resist the same type", () => {
		for (let stratum of STRATA) {
			let locals = SPECIES.filter(
				(species) => STATS[species].stratum === stratum && !isBoss(species) && !isHomeless(species),
			);
			for (let floor of FLOORS) {
				let resisted = locals.flatMap((species) => shownOn(species, "common", floor).resists);
				for (let type of new Set(resisted)) {
					let share = resisted.filter((other) => other === type).length / locals.length;
					expect(share, `${type} in ${stratum} on ${floor}`).toBeLessThanOrEqual(0.5);
				}
			}
		}
	});
});

describe("what each depth reveals", () => {
	test.each([
		[1, "common", 0, false],
		[15, "common", 0, false],
		[16, "common", 1, false],
		[45, "common", 1, false],
		[46, "common", 2, false],
		[1, "champion", 1, false],
		[16, "champion", 2, false],
		[46, "champion", 2, false],
		[15, "boss", 1, false],
		[16, "boss", 1, true],
		[46, "boss", 2, true],
	] as const)(
		"on floor %i a %s shows %i resistances, immune: %s",
		(floor, tier, resists, immune) => {
			let shown = shownOn(tier === "boss" ? "talos" : "crab", tier, floor);
			expect(shown.resists).toHaveLength(resists);
			expect(shown.immune !== null).toBe(immune);
		},
	);

	test("champions, wanderers and the guardian are one tier, and strong foes are common", () => {
		expect(tierOf(createFoe(1, "crab", CENTER, { strong: true }))).toBe("common");
		expect(tierOf(createFoe(1, "crab", CENTER, { traits: ["ward"] }))).toBe("champion");
		expect(tierOf(createFoe(1, "guardian", CENTER))).toBe("champion");
		expect(tierOf(createFoe(1, "talos", CENTER))).toBe("boss");
	});

	test("a resistance takes a quarter up to floor 15, and three quarters on the last", () => {
		expect(resistanceAt(1)).toBe(0.25);
		expect(resistanceAt(15)).toBe(0.25);
		expect(resistanceAt(45)).toBeCloseTo(0.5);
		expect(resistanceAt(75)).toBe(0.75);
		expect(resistanceAt(200)).toBe(0.75);
	});
});

describe("a hit", () => {
	test("takes half more life from the weak, less from who resists it, and nothing from the immune", () => {
		expect(lost("crab", "blunt", 1)).toBeCloseTo(1.5);
		expect(lost("crab", "slash", 1)).toBe(1);
		expect(lost("crab", "slash", 1, ["ward"])).toBeCloseTo(0.75);
		expect(lost("crab", "slash", 75)).toBeCloseTo(0.25);
		expect(lost("crab", "wind", 75)).toBe(1);
	});

	test("counts its type once on a life bar", () => {
		let [plain, weak] = (["slash", "blunt"] as const).map((damage) => {
			let foe = createFoe(1, "talos", CENTER, { floor: 1 });
			foe.armor = { protection: 0, condition: 0 };
			let before = foe.life;
			let game = arena({}, [foe]);
			hurt(game, foe, { damage, power: 0.5, direction: AHEAD }, 0);
			return before - foe.life;
		});
		expect(weak! / plain!).toBeCloseTo(WEAKNESS.weak);
	});

	test("gets through an armor that stops the same power of another type", () => {
		let stopped = (["slash", "blunt"] as const).map((damage) => {
			let foe = target("crab");
			foe.armor = { protection: 5, condition: 1 };
			let game = arena({}, [foe]);
			game.takeEvents();
			hurt(game, foe, { damage, power: 4, direction: AHEAD }, 0);
			return game.takeEvents().some(({ kind }) => kind === "stopped");
		});
		expect(stopped).toEqual([true, false]);
	});

	test("leaves nothing on the immune, which notices the character all the same", () => {
		let foe = createFoe(1, "arachne", { x: CENTER.x + 40, y: CENTER.y }, { floor: 16 });
		let game = arena({}, [foe]);
		game.floor = 16;
		let before = foe.life;
		let effects = { poison: 5, slow: 5, burn: 5 };
		hurt(game, foe, { damage: "darkness", power: 9, direction: AHEAD, effects }, 2);
		expect(foe).toMatchObject({ life: before, poisoned: 0, slowed: 0, burning: 0 });
		expect(foe.action.kind).toBe("hunt");
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("immune");
	});

	test("made with the weapon of the character says it, played through the buttons", () => {
		let game = arena({ right: weapon("hammer") }, [target("skeleton")]);
		let events = [...press(game, "right"), ...hold(game, {}, 1)];
		expect(events).toContain("weak");
		expect(game.progress.findings).toEqual([{ species: "skeleton", damage: "blunt", times: 1 }]);
	});
});

describe("fire and poison", () => {
	/** The life a second of an ailment takes from a species on a floor. */
	function ailed(species: FoeSpecies, ailment: "burning" | "poisoned", floor = 1): number {
		let foe = Object.assign(target(species), { [ailment]: 5 });
		let game = arena({}, [foe]);
		game.floor = floor;
		hold(game, {}, 1);
		return 999 - foe.life;
	}

	test("take more from the weak and less from who resists them", () => {
		expect(ailed("spider", "burning") / ailed("skeleton", "burning")).toBeCloseTo(1.5);
		expect(ailed("sprite", "poisoned") / ailed("skeleton", "poisoned")).toBeCloseTo(1.5);
		expect(ailed("wight", "poisoned", 75) / ailed("crab", "poisoned", 75)).toBeCloseTo(0.25);
	});

	test("never hold on an immune boss, whatever lit it", () => {
		let foe = createFoe(1, "talos", { x: CENTER.x + 60, y: CENTER.y }, { floor: 16 });
		let game = arena({}, [foe]);
		game.floor = 16;
		foe.burning = 5;
		let before = foe.life;
		hold(game, {}, 0.1);
		expect(foe.burning).toBe(0);
		expect(foe.life).toBe(before);
	});
});

describe("what the player finds out", () => {
	test("is said with a word the first times, and kept by species and type", () => {
		let findings = noFindings();
		let said = [1, 2, 3, 4].map(() => findOut(findings, "wolf", "fire"));
		expect(said).toEqual([true, true, true, false]);
		expect(findOut(findings, "wolf", "ice")).toBe(true);
		expect(findings).toHaveLength(2);
	});

	test("comes from what a verdict multiplies", () => {
		expect([null, "weak", "resists", "immune"].map((one) => factorOf(one as never, 1))).toEqual([
			1, 1.5, 0.75, 0,
		]);
	});
});
