/**
 * The steps of a prayer in order, what each answer changes, and where the Guild stops a character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GodId } from "../types";

import { noAttributes } from "../progress";
import { GODS } from "../types";

import type { Believer, Prayer } from "./prayer";
import type { MissionState } from "./types";

import { LEVEL_REPUTATION, MISSION_SCORE } from "./balance";
import { amountOf, featAsked, featsOf } from "./feats";
import { newGrowth } from "./layers";
import { answerPrayer, beginPrayer, gateAt } from "./prayer";

/** A character ready for their god's mission, on a day without hints. */
function ready(god: GodId, mission?: MissionState): Believer {
	let growth = newGrowth();
	growth.record.feats[god] = amountOf(god, featsOf(god)[0]!);
	growth.record.deeds.fought = 40;
	if (mission !== undefined) growth.mission = mission;
	let attributes = { ...noAttributes(), strength: MISSION_SCORE };
	return { growth, attributes, god, deepest: 8, day: 1 };
}

/** Answers a step and leaves the character as it became. */
function answer(prayer: Prayer | null, isYes: boolean, believer: Believer) {
	if (prayer === null) throw new Error("The prayer was already over");
	let after = answerPrayer(prayer, isYes, { believer, seed: 7 });
	return { ...after, believer: { ...believer, ...after } };
}

describe.each(GODS)("a prayer to %s", (god) => {
	test("tells what was written, offers the mission, and a yes accepts it", () => {
		let believer = ready(god);
		let first = beginPrayer(believer, { ...noAttributes(), strength: 480 }, 7);

		expect(first).toMatchObject({
			step: "written",
			written: [{ attribute: "strength", before: "E", after: "D", isNewLetter: true }],
		});
		let offer = answer(first, true, believer);
		expect(offer.prayer).toMatchObject({ step: "offer", god, floor: 8 });
		let taken = answer(offer.prayer, true, believer);
		expect(taken.prayer).toBeNull();
		expect(taken.growth.mission).toMatchObject({ state: "taken", god, floor: 8 });
	});

	test("leaves the mission offered after a no", () => {
		let believer = ready(god);
		let offer = beginPrayer(believer, believer.attributes, 7);
		let left = answer(offer, false, believer);

		expect(left).toMatchObject({ prayer: null, reputation: 0 });
		expect(left.growth).toBe(believer.growth);
		expect(beginPrayer(left.believer, believer.attributes, 7)).toEqual(offer);
	});

	test("goes up a level once the mission is won, and then lets the player choose the skill", () => {
		let believer = ready(god, { state: "won", tries: 0, god });
		let ask = beginPrayer(believer, believer.attributes, 7);
		expect(ask).toEqual({ step: "ask", god });

		let risen = answer(ask, true, believer);
		expect(risen.prayer).toMatchObject({ step: "risen", level: 2 });
		expect(risen.reputation).toBe(LEVEL_REPUTATION);
		expect(risen.attributes).toEqual(noAttributes());

		let asked = answer(risen.prayer, true, risen.believer);
		let feat = featAsked(risen.growth, god);
		expect(asked.prayer).toEqual({ step: "feat", god, feat, needed: amountOf(god, feat) });
		expect(feat).not.toBe(featsOf(god)[0]);

		let choose = answer(asked.prayer, true, risen.believer);
		expect(choose.prayer).toMatchObject({ step: "choose", god, choice: { level: 2 } });
		expect(choose.growth).toBe(risen.growth);

		let later = answer(choose.prayer, false, choose.believer);
		expect(later).toMatchObject({ prayer: null, growth: { skills: [] } });
		expect(beginPrayer(later.believer, noAttributes(), 7)).toEqual(choose.prayer);

		let learned = answer(choose.prayer, true, choose.believer);
		expect(learned.prayer).toBeNull();
		expect(learned.growth.skills).toHaveLength(1);
	});

	test("keeps growing on the same level after a no", () => {
		let believer = ready(god, { state: "won", tries: 0, god });
		let stayed = answer(beginPrayer(believer, believer.attributes, 7), false, believer);

		expect(stayed.prayer).toBeNull();
		expect(stayed.growth.mission.state).toBe("won");
		expect(stayed.attributes).toBe(believer.attributes);
	});
});

test("without a god the statue only tells what it wrote", () => {
	let believer: Believer = { ...ready("tyr"), god: null };
	let first = beginPrayer(believer, noAttributes(), 7);

	expect(first).toMatchObject({ step: "written", hint: null });
	expect(answer(first, true, believer).prayer).toBeNull();
	expect(beginPrayer(believer, believer.attributes, 7)).toBeNull();
});

test("the Guild opens a stratum for each level, and keeps open what was already reached", () => {
	let growth = newGrowth();
	let second = { ...growth, layers: [noAttributes()] };

	expect(gateAt(15, growth, 14)).toBeNull();
	expect(gateAt(16, growth, 15)).toEqual({ kind: "level", floor: 16, level: 2 });
	expect(gateAt(16, second, 15)).toBeNull();
	expect(gateAt(20, growth, 20)).toBeNull();
	expect(gateAt(21, growth, 20)).toEqual({ kind: "level", floor: 21, level: 2 });
	expect(gateAt(31, growth, 30)).toEqual({ kind: "level", floor: 31, level: 3 });
});
