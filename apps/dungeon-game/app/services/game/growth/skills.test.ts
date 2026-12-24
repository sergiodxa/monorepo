/**
 * Skills: what the character did weighs the one they get, none repeats in more levels than anyone will
 * reach, and every one of them changes something in a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import { noAttributes } from "../progress";

import type { Blow, GrowthEffects, Moment } from "./effects";
import type { SkillId } from "./skills";
import type { Deed, EarnedSkill, GrowthProgress } from "./types";

import { CALM, effectsOf, lastFlame, strikeOf } from "./effects";
import { newGrowth } from "./layers";
import { emptyRecord, mainDeed, weightOf } from "./record";
import { chooseSkill, SKILL_IDS, SKILLS } from "./skills";
import { DEEDS } from "./types";
import { newTrip } from "./witness";

/** A character with some skills. */
function withSkills(...skills: EarnedSkill["skill"][]): GrowthProgress {
	return {
		...newGrowth(),
		skills: skills.map((skill, index) => ({ skill, level: index + 2, deed: "fought" })),
	};
}

/** A character who did some things during the level. */
function whoDid(deeds: Partial<Record<Deed, number>>): GrowthProgress {
	let record = emptyRecord();
	return { ...newGrowth(), record: { ...record, deeds: { ...record.deeds, ...deeds } } };
}

/** How often each deed earns the skill, over many seeds. */
function sharesOf(growth: GrowthProgress): Partial<Record<Deed, number>> {
	let shares: Partial<Record<Deed, number>> = {};
	for (let seed = 0; seed < 2000; seed++) {
		let { deed } = chooseSkill(growth, createRandom(seed))!;
		shares[deed] = (shares[deed] ?? 0) + 1 / 2000;
	}
	return shares;
}

describe("the choice", () => {
	test("follows what the character did most", () => {
		let {
			fought = 0,
			hurt = 0,
			magic = 0,
		} = sharesOf(whoDid({ magic: 200, hurt: 20, fought: 90 }));
		expect(magic).toBeGreaterThan(0.65);
		expect(hurt).toBeGreaterThan(fought);
		expect(fought).toBeGreaterThan(0.02);
	});

	test("only brings what the character did", () => {
		expect(Object.keys(sharesOf(whoDid({ dodged: 5, fought: 40 }))).sort()).toEqual([
			"dodged",
			"fought",
		]);
	});

	test("answers nothing for a character who did nothing", () => {
		expect(chooseSkill(newGrowth(), createRandom(1))).toBeNull();
		expect(mainDeed(emptyRecord())).toBeNull();
	});

	test("one thing done without rest counts up to a limit", () => {
		let some = weightOf(whoDid({ melee: 640 }).record, "melee");
		expect(weightOf(whoDid({ melee: 64_000 }).record, "melee")).toBe(some);
		expect(mainDeed(whoDid({ melee: 100, bow: 300 }).record)).toBe("bow");
	});

	test("never repeats, and lasts for ten levels even to someone who only uses a sword", () => {
		let growth = whoDid({ melee: 160, hurt: 20, deep: 8, stronger: 20, fought: 90 });
		for (let seed = 0; seed < 50; seed++) {
			let owned: EarnedSkill[] = [];
			for (let level = 2; level <= 12; level++) {
				let chosen = chooseSkill({ ...growth, skills: owned }, createRandom(`${seed}-${level}`));
				expect(chosen, `level ${level}`).not.toBeNull();
				owned.push({ ...chosen!, level });
			}
			expect(new Set(owned.map(({ skill }) => skill)).size).toBe(owned.length);
		}
	});

	test("every deed can earn at least two skills", () => {
		for (let deed of DEEDS) {
			let skills = SKILL_IDS.filter((id) => SKILLS[id].deed === deed);
			expect(skills.length, deed).toBeGreaterThanOrEqual(2);
		}
	});
});

/** A blow no skill adds anything to. */
const BLOW: Readonly<Blow> = {
	with: "melee",
	near: 1,
	combo: 0,
	isFinisher: false,
	isUnseen: false,
	isStronger: false,
	sinceDodge: null,
	held: 0,
};

/** What each skill about the character changes, and when. */
const EFFECTS: ReadonlyArray<[SkillId, Partial<GrowthEffects>, Partial<Moment>?]> = [
	["deep-well", { mana: 1.4 }],
	["clear-spring", { manaRecovery: 1.5 }],
	["quick-tongue", { chant: 0.7 }],
	["living-ember", { spellPower: 1.2 }],
	["quick-hands", { swing: 1.15 }],
	["kind-edge", { weaponWear: 0.6 }],
	["light-string", { draw: 1.25 }],
	["gritted-teeth", { cost: 0.75 }, { wounds: 1 }],
	["mended-seams", { armorWear: 0.7 }],
	["quick-sip", { drink: 0.6 }],
	["rooted-feet", { stagger: 0.5 }, { near: 3 }],
	["light-feet", { rollCost: 0.75 }],
	["long-roll", { roll: 1.2 }],
	["firm-arm", { guardCost: 0.75 }],
	["patient-hand", { parry: 1.35 }],
	["second-wind", { parryStamina: 25 }],
	["soft-step", { noise: 0.65 }],
	["fire-keeper", { camp: 1 }],
	["night-eyes", { light: 1.25 }],
	["long-road", { runCost: 0.6 }],
	["unshaken", { strongGuardCost: 0.6 }],
	["open-lungs", { stamina: 120 }],
	["steady-breath", { recovery: 1.2 }],
	["quick-study", { learning: 1.1 }],
	["spare-loop", { beltPotions: 1 }],
];

/** What each skill about a blow multiplies it by, and a blow it leaves alone. */
const STRIKES: ReadonlyArray<[SkillId, Partial<Blow>, number, Partial<Blow>]> = [
	["final-cut", { isFinisher: true, combo: 5 }, 1.6, { isFinisher: true, combo: 4 }],
	["true-flight", { with: "bow" }, 1.2, { with: "melee" }],
	["many-hands", { near: 4 }, 1.24, { near: 1 }],
	["riposte", { sinceDodge: 1 }, 1.6, { sinceDodge: 1.5 }],
	["cold-start", { isUnseen: true }, 1.3, {}],
	["giant-slayer", { isStronger: true }, 1.25, {}],
];

describe("normal skills", () => {
	test.each(EFFECTS)("%s changes only its own effect", (skill, changed, moment = {}) => {
		let now = { ...CALM, ...moment };
		let plain = effectsOf(newGrowth(), noAttributes(), now);
		expect(effectsOf(withSkills(skill), noAttributes(), now)).toEqual({ ...plain, ...changed });
	});

	test.each(["gritted-teeth", "rooted-feet"] as const)("%s waits for its moment", (skill) => {
		let plain = effectsOf(newGrowth(), noAttributes());
		expect(effectsOf(withSkills(skill), noAttributes())).toEqual(plain);
	});

	test.each(STRIKES)("%s strengthens its own blows", (skill, blow, power, other) => {
		expect(strikeOf(withSkills(skill), { ...BLOW, ...blow }).power).toBeCloseTo(power);
		expect(strikeOf(newGrowth(), { ...BLOW, ...blow }).power).toBe(1);
		expect(strikeOf(withSkills(skill), { ...BLOW, ...other }).power).toBe(1);
	});

	test("all of them are covered here", () => {
		let covered = [...EFFECTS.map(([id]) => id), ...STRIKES.map(([id]) => id)];
		expect(covered.sort()).toEqual([...SKILL_IDS].sort());
	});

	test("work together", () => {
		let growth = withSkills("final-cut", "giant-slayer", "open-lungs", "steady-breath");
		let blow = { ...BLOW, isFinisher: true, combo: 6, isStronger: true };
		expect(strikeOf(growth, blow)).toEqual({ power: 1.6 * 1.25, isCritical: true });
		expect(effectsOf(growth, noAttributes())).toMatchObject({ stamina: 120, recovery: 1.2 });
	});

	test("many foes help up to a limit", () => {
		let power = (near: number) => strikeOf(withSkills("many-hands"), { ...BLOW, near }).power;
		expect(power(6)).toBeCloseTo(1.4);
		expect(power(20)).toBe(power(6));
	});
});

describe("unique skills", () => {
	test("Last Flame saves the character once in each trip", () => {
		let growth = withSkills("last-flame");
		let saved = lastFlame(growth, newTrip());
		expect(saved).toMatchObject({ isFlameSpent: true });
		expect(lastFlame(growth, saved!)).toBeNull();
		expect(lastFlame(growth, newTrip())).not.toBeNull();
		expect(lastFlame(newGrowth(), newTrip())).toBeNull();
	});

	test("Oath grows for as long as the charge is held, up to a limit", () => {
		let power = (held: number) => strikeOf(withSkills("oath"), { ...BLOW, held }).power;
		expect([0, 1, 2, 3, 30].map(power)).toEqual([1, 1.5, 2, 2.5, 2.5]);
	});

	test("Echo and Void Step tell the fight what they do", () => {
		expect(effectsOf(withSkills("echo"), noAttributes()).echo).toBe(0.25);
		expect(effectsOf(withSkills("void-step"), noAttributes()).voidStep).toBe(0.9);
	});
});

describe("the effects read many times a step", () => {
	test("are the same object while the character stays the same", () => {
		let growth = newGrowth();
		let attributes = noAttributes();

		expect(effectsOf(growth, { ...attributes })).toBe(effectsOf(growth, attributes));
	});

	test("follow a score changed in place, a new skill and a wound", () => {
		let growth = newGrowth();
		let attributes = noAttributes();
		let before = effectsOf(growth, attributes);
		attributes.strength = 300;
		let stronger = effectsOf(growth, attributes);
		let skills = [{ skill: "gritted-teeth", level: 2, deed: "hurt" } as const];
		let skilled = { ...growth, skills };

		expect(stronger.power).toBeGreaterThan(before.power);
		expect(effectsOf(skilled, attributes, { wounds: 1, near: 0 }).cost).toBeLessThan(
			effectsOf(skilled, attributes).cost,
		);
	});

	test("follow a skill and a level added in place, and a level changed in place", () => {
		let growth = newGrowth();
		let attributes = noAttributes();
		let calls = [effectsOf(growth, attributes)];
		growth.skills.push({ skill: "quick-hands", level: 2, deed: "melee" });
		calls.push(effectsOf(growth, attributes));
		growth.layers.push({ ...noAttributes(), strength: 500 });
		calls.push(effectsOf(growth, attributes));
		growth.layers[0]!.strength = 800;
		calls.push(effectsOf(growth, attributes));

		expect(calls[1]!.swing).toBeGreaterThan(calls[0]!.swing);
		expect(calls[2]!.power).toBeGreaterThan(calls[1]!.power);
		expect(calls[3]!.power).toBeGreaterThan(calls[2]!.power);
	});
});
