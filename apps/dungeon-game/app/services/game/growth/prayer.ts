/**
 * What a prayer brings, one step after another: what the statue wrote, the mission the god offers, the
 * question of the new level, the level itself and its skill. The game waits at each step for an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Attributes } from "../progress";
import type { GodId } from "../types";

import type { Written } from "./layers";
import type { EarnedSkill, GrowthProgress, UniqueSkill } from "./types";

import { FLOORS_PER_LEVEL, LEVEL_REPUTATION } from "./balance";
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
	/** The new level, and the skill that comes with it. */
	| { step: "risen"; god: GodId; level: number; skill: EarnedSkill | null }
	/** The new skill, by itself. */
	| { step: "skill"; god: GodId; skill: EarnedSkill };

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

/**
 * Begins a prayer, right after the pending experience is applied; `before` is how the attributes were.
 * It is null when the statue has nothing to say.
 */
export function beginPrayer(believer: Believer, before: Attributes, seed: number): Prayer | null {
	let { attributes, day, god, growth } = believer;
	let lines = written(before, attributes);
	let hint = god === null ? null : hintOf(growth, seed, day);
	if (lines.length > 0 || hint !== null) return { step: "written", written: lines, hint };
	return askOf(believer);
}

/**
 * Answers the step the prayer is at: `isYes` accepts what it asks, and any answer moves on from what it
 * only tells. The playthrough should be saved after a yes.
 */
export function answerPrayer(
	prayer: Prayer,
	isYes: boolean,
	{ believer, seed }: { believer: Believer; seed: number },
): Answered {
	let { attributes, growth } = believer;
	let same = { growth, attributes, reputation: 0 };
	if (prayer.step === "written") return { ...same, prayer: askOf(believer) };
	if (prayer.step === "risen") {
		let { god, skill } = prayer;
		return { ...same, prayer: skill === null ? null : { step: "skill", god, skill } };
	}
	if (prayer.step === "skill" || !isYes) return { ...same, prayer: null };
	if (prayer.step === "offer") {
		let taken = takeMission(growth, believer);
		return { ...same, prayer: null, growth: isFailure(taken) ? growth : taken.data };
	}
	let risen = rise(growth, { attributes, seed });
	if (isFailure(risen)) return { ...same, prayer: null };
	let { skill } = risen.data;
	return {
		prayer: { step: "risen", god: prayer.god, level: levelOf(risen.data.growth), skill },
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
