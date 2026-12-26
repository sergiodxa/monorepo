/**
 * What a prayer brings, one step after another: what the statue wrote, the mission the god offers, the
 * question of the new level, the level itself and the choice of its skill. The game waits at each step for an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Attributes } from "../progress";
import type { GodId } from "../types";

import type { Written } from "./layers";
import type { FeatName, GrowthProgress, SkillChoice, UniqueSkill } from "./types";

import { FLOORS_PER_LEVEL, LEVEL_REPUTATION } from "./balance";
import { choiceOf, learnSkill } from "./choices";
import { amountOf, featAsked } from "./feats";
import { deepestAllowed, levelOf, written } from "./layers";
import { missionFloor, missionStatus, takeMission } from "./missions";
import { rise } from "./rise";
import { hintOf } from "./uniques";

/** The step of a prayer the player is reading. */
export type Prayer =
	/** What the statue wrote, and on some mornings a hint, by itself when there was nothing to write. */
	| {
			step: "written";
			written: Written[];
			hint: { skill: UniqueSkill; isMet: boolean } | null;
	  }
	/** The mission, waiting for a yes, with the floor it would be on. */
	| { step: "offer"; god: GodId; floor: number }
	/** Whether to go up a level now. */
	| { step: "ask"; god: GodId }
	/** The new level, and whether every skill was already learned. */
	| { step: "risen"; god: GodId; level: number; isLast: boolean }
	/** The feat the god asks for on the new level, and how many times. */
	| { step: "feat"; god: GodId; feat: FeatName; needed: number }
	/** Which skill of a level to keep. A character who used a cheat may have no god yet. */
	| { step: "choose"; god: GodId | null; choice: SkillChoice };

/** What a prayer reads of the playthrough. `Progress` fits it. */
export interface Believer {
	growth: GrowthProgress;
	attributes: Attributes;
	god: GodId | null;
	deepest: number;
	day: number;
}

/** What an answer changes: the next step, and what the playthrough becomes. */
export interface Answered {
	/** The next step, or null once the prayer is over. */
	prayer: Prayer | null;
	growth: GrowthProgress;
	attributes: Attributes;
	/** What the town's opinion rises by. */
	reputation: number;
}

/** What the god asks once the experience is written, or null when they have nothing to ask. */
function askOf({ attributes, deepest, god, growth }: Believer): Prayer | null {
	if (god === null) return null;
	let { state } = missionStatus(growth, attributes, god);
	if (state === "won") return { step: "ask", god };
	if (state !== "offered") return null;
	return { step: "offer", god, floor: missionFloor(levelOf(growth), deepest) };
}

/** The skill still to be chosen, or null when every level already has its own. */
export function choosingOf({ god, growth }: Believer, seed: number): Prayer | null {
	let choice = choiceOf(growth, seed);
	return choice === null ? null : { step: "choose", god, choice };
}

/** What the god of a new level asks for, or null without a god. */
export function askingOf({ god, growth }: Pick<Believer, "god" | "growth">): Prayer | null {
	if (god === null) return null;
	let feat = featAsked(growth, god);
	return { step: "feat", god, feat, needed: amountOf(god, feat) };
}

/** What follows once a step is read: the skills still to choose, and then what the god asks. */
function nextOf(believer: Believer, seed: number): Prayer | null {
	return choosingOf(believer, seed) ?? askOf(believer);
}

/**
 * Begins a prayer, right after the pending experience is applied; `before` is how the attributes were.
 * It is null when the statue has nothing to say.
 */
export function beginPrayer(believer: Believer, before: Attributes, seed: number): Prayer | null {
	let { attributes, day, god, growth } = believer;
	let lines = written(before, attributes);
	let hint = god === null ? null : hintOf(growth, seed, day);
	if (lines.length > 0 || hint !== null) return { step: "written", written: lines, hint };
	return nextOf(believer, seed);
}

/**
 * Answers the step the prayer is at: `isYes` accepts what it asks, and any answer moves on from what it
 * only tells. Of the skills to choose, a yes keeps the one at `pick`, and a no leaves them for the next
 * prayer. The playthrough should be saved after a yes.
 */
export function answerPrayer(
	prayer: Prayer,
	isYes: boolean,
	{ believer, pick = 0, seed }: { believer: Believer; pick?: number; seed: number },
): Answered {
	let { attributes, growth } = believer;
	let same = { growth, attributes, reputation: 0 };
	if (prayer.step === "risen") return { ...same, prayer: askingOf(believer) };
	if (prayer.step === "written" || prayer.step === "feat") {
		return { ...same, prayer: nextOf(believer, seed) };
	}
	if (prayer.step === "choose") {
		let skill = prayer.choice.options[pick];
		if (!isYes || skill === undefined) return { ...same, prayer: askOf(believer) };
		let learned = learnSkill(growth, skill);
		return { ...same, growth: learned, prayer: nextOf({ ...believer, growth: learned }, seed) };
	}
	if (!isYes) return { ...same, prayer: null };
	if (prayer.step === "offer") {
		let taken = takeMission(growth, believer);
		return { ...same, prayer: null, growth: isFailure(taken) ? growth : taken.data };
	}
	let risen = rise(growth, { attributes, seed });
	if (isFailure(risen)) return { ...same, prayer: null };
	let isLast = choiceOf(risen.data.growth, seed) === null;
	return {
		prayer: { step: "risen", god: prayer.god, level: levelOf(risen.data.growth), isLast },
		growth: risen.data.growth,
		attributes: risen.data.attributes,
		reputation: LEVEL_REPUTATION,
	};
}

/**
 * What stops the character on the way down: the Guild, until they are registered, or the first floor closed
 * to them, with the level that opens it.
 */
export type Gate = { kind: "guild" } | LevelGate;

/** The first floor closed to a level. */
export interface LevelGate {
	kind: "level";
	floor: number;
	level: number;
}

/** Where the Guild stops the character, or null when a floor is open to them. */
export function gateAt(floor: number, growth: GrowthProgress, deepest: number): LevelGate | null {
	let last = deepestAllowed(levelOf(growth), deepest);
	if (floor <= last) return null;
	return { kind: "level", floor: last + 1, level: Math.ceil((last + 1) / FLOORS_PER_LEVEL) };
}
