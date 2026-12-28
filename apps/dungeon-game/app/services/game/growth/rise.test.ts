/**
 * From the fight to the new level: what is written down of each deed, the secret conditions, the level
 * that opens after the mission, and that a save keeps all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import type { GodId } from "../types";

import { AFFINITY } from "../balance";
import { applyExperience, noAttributes } from "../progress";

import type { GrowthNews, GrowthProgress, Happening, Trip } from "./types";

import { FEATS, MISSION_SCORE, OATH_FIGHTS, TRIP } from "./balance";
import { choiceOf, learnSkill, optionsOf } from "./choices";
import { nextFeat } from "./feats";
import { growthOfOldSave, learned, levelOf, newGrowth } from "./layers";
import { rise } from "./rise";
import { GROWTH } from "./schema";
import { hintOf, uniqueOf, uniquesWaiting } from "./uniques";
import { newTrip, witness } from "./witness";

/** Tells several things in a row. */
function tell(growth: GrowthProgress, happenings: Happening[], god: GodId | null = null) {
	let trip: Trip = newTrip();
	let now = growth;
	let news: GrowthNews[] = [];
	for (let happening of happenings) {
		let after = witness({ god, growth: now, trip }, happening);
		({ growth: now, trip } = after);
		news.push(...after.news);
	}
	return { growth: now, trip, news };
}

/** A foe falls. */
function felled(changes: Partial<Happening & { kind: "felled" }> = {}): Happening {
	return {
		kind: "felled",
		with: "melee",
		isStrong: false,
		isBoss: false,
		isUnseen: false,
		isMission: false,
		wounds: 0,
		...changes,
	};
}

/** Any room's foes wake up. */
const FIGHT: Happening = { kind: "fight", isMission: false };

/** The growth with its mission already won. */
function won(growth: GrowthProgress): GrowthProgress {
	return { ...growth, mission: { state: "won", tries: 0, god: "tyr" } };
}

describe("the record", () => {
	test("counts each thing the character does", () => {
		let { growth } = tell(
			newGrowth(),
			[
				{ kind: "arrived", floor: 4 },
				{ kind: "arrived", floor: 3 },
				FIGHT,
				{ kind: "struck", with: "melee", near: 3, isMission: false },
				{ kind: "struck", with: "bow", near: 1, isMission: false, isUnseen: true },
				{ kind: "struck", with: "fire", near: 5, isMission: false },
				{ kind: "cast", isBasic: true },
				{ kind: "attacked", result: "wounded" },
				{ kind: "attacked", result: "dodged" },
				{ kind: "attacked", result: "parried" },
				{ kind: "attacked", result: "blocked" },
				felled({ isStrong: true, isUnseen: true }),
				felled({ with: "fire" }),
				{ kind: "fled", isMission: false },
			],
			"tyr",
		);
		expect(growth.record).toEqual({
			deeds: {
				magic: 1,
				melee: 1,
				bow: 1,
				hurt: 1,
				surrounded: 1,
				dodged: 1,
				guarded: 2,
				unseen: 1,
				deep: 4,
				stronger: 1,
				fought: 2,
			},
			feats: {
				tyr: 1,
				neith: 0,
				kagutsuchi: 0,
				athena: 0,
				thor: 0,
				hermes: 0,
				pollux: 0,
				skadi: 0,
				illapa: 0,
				hecate: 0,
				shu: 0,
				pachamama: 0,
				amaterasu: 0,
				morrigan: 0,
				hades: 0,
				ogun: 0,
				cernunnos: 0,
				odin: 0,
				loki: 0,
				hephaestus: 0,
				poseidon: 0,
			},
			fights: 1,
			fled: 1,
			isWhole: true,
		});
	});

	test("counts for Neith the hit that surprises a foe, whether or not it falls to it", () => {
		let surprise: Happening = {
			kind: "struck",
			with: "melee",
			near: 1,
			isMission: false,
			isUnseen: true,
		};
		let { growth } = tell(
			newGrowth(),
			[surprise, felled(), surprise, felled({ isUnseen: true }), { ...surprise, isUnseen: false }],
			"neith",
		);
		expect(growth.record.feats.neith).toBe(2);
		expect(growth.record.deeds.unseen).toBe(1);
	});

	test("ignores foes far below the character", () => {
		let growth = { ...newGrowth(), layers: [noAttributes()] };
		let after = tell(growth, [{ kind: "arrived", floor: 1 }, felled({ isUnseen: true })]);
		expect(after.growth.record).toEqual(growth.record);
	});

	test("leaves what it was given as it was", () => {
		let growth = newGrowth();
		tell(growth, [FIGHT, { kind: "cast", isBasic: true }, felled({ isBoss: true })]);
		expect(growth).toEqual(newGrowth());
	});

	test("tells once when the god's feat is done", () => {
		let parries = Array.from({ length: FEATS.tyr.parried + 3 }, (): Happening => ({
			kind: "attacked",
			result: "parried",
		}));
		expect(tell(newGrowth(), parries, "tyr").news).toEqual([
			{ kind: "feat", god: "tyr", feat: "parried" },
		]);
		expect(tell(newGrowth(), parries, "neith").news).toEqual([]);
	});

	test("adds dodges with a two-handed weapon to the parries a playthrough already had", () => {
		let growth = newGrowth();
		growth.record.feats.tyr = FEATS.tyr.parried - 2;
		let parry: Happening = { kind: "attacked", result: "parried" };
		let dodge: Happening = { kind: "attacked", result: "dodged", isTwoHanded: true };
		let after = tell(growth, [parry, dodge], "tyr");
		expect(after.growth.record.feats.tyr).toBe(FEATS.tyr.parried);
		expect(after.news).toEqual([{ kind: "feat", god: "tyr", feat: "parried" }]);
	});
});

describe("secret conditions", () => {
	let boss = (wounds = 0) => felled({ isBoss: true, wounds });
	let touch: Happening = { kind: "attacked", result: "stopped" };
	let basic: Happening = { kind: "cast", isBasic: true };
	let sword: Happening = { kind: "struck", with: "melee", near: 1, isMission: false };

	test.each([
		["last-flame", [FIGHT, touch, boss(2)]],
		["void-step", [FIGHT, sword, { kind: "attacked", result: "dodged" }, boss()]],
		["echo", [FIGHT, touch, basic, basic, boss(1)]],
	] as const)("%s is met by its own fight", (skill, happenings) => {
		let { growth, news } = tell(newGrowth(), [...happenings]);
		expect(growth.secrets).toEqual([skill]);
		expect(news).toEqual([{ kind: "stirred" }]);
	});

	test.each([
		["being touched, and the sword", [FIGHT, touch, sword, basic, boss(1)]],
		["a stronger spell", [FIGHT, touch, basic, { kind: "cast", isBasic: false }, boss()]],
		["a foe that is no boss", [FIGHT, basic, felled({ isStrong: true, wounds: 2 })]],
	] as const)("%s meets none", (_, happenings) => {
		expect(tell(newGrowth(), [...happenings]).growth.secrets).toEqual([]);
	});

	test("stepping out of a fight and back forgives nothing", () => {
		let out: Happening = { kind: "fled", isMission: false };
		expect(tell(newGrowth(), [FIGHT, touch, sword, out, boss()]).growth.secrets).toEqual([]);
	});

	test("each fight is judged on its own", () => {
		let { growth } = tell(newGrowth(), [FIGHT, touch, { kind: "cleared" }, FIGHT, sword, boss()]);
		expect(growth.secrets).toEqual(["void-step"]);
	});

	test("the oath is a whole level without leaving a fight", () => {
		let fights = Array.from({ length: OATH_FIGHTS }, () => FIGHT);
		expect(uniquesWaiting(tell(newGrowth(), fights).growth)).toEqual(["oath"]);
		expect(uniquesWaiting(tell(newGrowth(), fights.slice(1)).growth)).toEqual([]);
		expect(uniquesWaiting(tell(growthOfOldSave(), fights).growth)).toEqual([]);
		let left = tell(newGrowth(), [...fights, { kind: "fled", isMission: false }]);
		expect(uniquesWaiting(left.growth)).toEqual([]);
	});
});

describe("a new level", () => {
	/** A character who fought through a level. */
	let trained = tell(newGrowth(), [
		{ kind: "cast", isBasic: true },
		{ kind: "attacked", result: "wounded" },
		felled({ isStrong: true }),
	]).growth;
	let attributes = { ...noAttributes(), strength: 620 };

	test("needs the mission won", () => {
		expect(rise(trained, { attributes, seed: 1 })).toMatchObject({ error: { reason: "not-won" } });
	});

	test("keeps the layer, opens an empty one and starts the record over", () => {
		let after = unwrap(rise(won(trained), { attributes, seed: 1 }));
		expect(levelOf(after.growth)).toBe(2);
		expect(after.attributes).toEqual(noAttributes());
		expect(after.growth).toEqual({
			...newGrowth(),
			layers: [attributes],
			choices: [{ level: 2, options: optionsOf(trained, 1) }],
			asked: [nextFeat(trained, { god: "tyr", level: 2, seed: 1 })],
		});
	});

	test("offers the same three skills however many times it is asked", () => {
		for (let seed = 0; seed < 30; seed++) {
			let options = optionsOf(trained, seed);
			expect(optionsOf(trained, seed)).toEqual(options);
			expect(new Set(options.map(({ skill }) => skill)).size).toBe(3);
			for (let { deed } of options) expect(["magic", "hurt", "stronger", "fought"]).toContain(deed);
		}
	});

	test("offers three skills to a character who did nothing", () => {
		expect(optionsOf(newGrowth(), 1)).toHaveLength(3);
	});

	test("keeps the choice until a skill is learned, and offers one to the levels of an older save", () => {
		let { growth } = unwrap(rise(won(trained), { attributes, seed: 1 }));
		let choice = choiceOf(growth, 1)!;
		expect(choice).toEqual({ level: 2, options: optionsOf(trained, 1) });
		let after = learnSkill(growth, choice.options[2]!);
		expect(after).toMatchObject({ skills: [choice.options[2]], choices: [] });
		expect(choiceOf(after, 1)).toBeNull();

		let older = { ...after, layers: [attributes, attributes, attributes] };
		let next = choiceOf(older, 1)!;
		expect(next.level).toBe(3);
		expect(next.options).toHaveLength(3);
		expect(next.options.map(({ skill }) => skill)).not.toContain(choice.options[2]!.skill);
	});

	test("offers every unique skill met before the others, until one is learned", () => {
		let ready = won({ ...trained, secrets: ["echo", "last-flame"] });
		for (let seed = 0; seed < 10; seed++) {
			let risen = unwrap(rise(ready, { attributes, seed })).growth;
			let { options } = choiceOf(risen, seed)!;
			expect(options.map(({ skill }) => skill).slice(0, 2)).toEqual(["echo", "last-flame"]);
			expect(options[2]!.deed).not.toBe("secret");
			let growth = learnSkill(risen, options[0]!);
			let again = tell(growth, [{ kind: "arrived", floor: 29 }, FIGHT, felled({ isBoss: true })]);
			expect(again.growth.secrets).toEqual([]);
			expect(uniqueOf(again.growth)).toBe("echo");
			for (let { deed } of optionsOf(again.growth, seed)) expect(deed).not.toBe("secret");
		}
	});
});

describe("hints", () => {
	test("come on some days, the same all day, until there is a unique skill", () => {
		let days = Array.from({ length: 60 }, (_, day) => hintOf(newGrowth(), 7, day));
		expect(days.filter((hint) => hint !== null)).toHaveLength(20);
		expect(new Set(days.map((hint) => hint?.skill)).size).toBe(5);
		expect(hintOf(newGrowth(), 7, 3)).toEqual(days[3]);
		let owner = { ...newGrowth(), skills: [{ skill: "oath", level: 2, deed: "secret" } as const] };
		expect(hintOf(owner, 7, 3)).toBeNull();
	});

	test("know when their condition is already met", () => {
		let met = { ...newGrowth(), secrets: ["echo", "last-flame", "void-step", "oath"] as const };
		expect(hintOf({ ...met, secrets: [...met.secrets] }, 7, 3)?.isMet).toBe(true);
	});
});

describe("the save", () => {
	let progress = s.object({ growth: GROWTH });

	test("from before levels reads as the first level", async () => {
		expect(await validate({}, progress)).toMatchObject({ data: { growth: growthOfOldSave() } });
	});

	test("keeps layers, skills, record, secrets and mission", async () => {
		let attributes = { ...noAttributes(), magic: 700 };
		let risen = unwrap(
			rise(won({ ...tell(newGrowth(), [felled()]).growth, secrets: ["echo"] }), {
				attributes,
				seed: 4,
			}),
		).growth;
		for (let growth of [
			risen,
			won(risen),
			{ ...risen, mission: { state: "taken", tries: 2, god: "neith", floor: 18 } } as const,
		]) {
			let read = await validate(structuredClone({ growth }), progress);
			expect(isSuccess(read) && read.data.growth).toEqual(growth);
		}
	});
});

test("a careful character gains a level in about four to ten trips, more at each level", () => {
	/** The trips until strength reaches a score, on floors of the character's own level. */
	let trips = (level: number, affinity: number, score = MISSION_SCORE) => {
		let growth = { ...newGrowth(), layers: Array.from({ length: level - 1 }, noAttributes) };
		let attributes = noAttributes();
		let count = 0;
		for (; attributes.strength < score; count++) {
			let strength = learned(growth, TRIP.strength, { floor: 15 * level - 7 }) * affinity;
			attributes = applyExperience(attributes, { ...noAttributes(), strength });
		}
		return count;
	};
	expect([1, 2, 3, 4, 5].map((level) => trips(level, 1))).toEqual([5, 7, 8, 9, 10]);
	expect([1, 2, 3, 4, 5].map((level) => trips(level, AFFINITY))).toEqual([4, 5, 6, 7, 8]);
	expect([1, 2, 3].map((level) => trips(level, AFFINITY, 900))).toEqual([12, 16, 19]);
});
