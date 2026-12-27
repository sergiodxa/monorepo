/**
 * The character's levels: what the layers are worth together, how much a foe still teaches, which floors
 * a level opens, and what the god notices when a prayer moves a letter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attribute, Attributes } from "../progress";

import { ATTRIBUTES, letterFor, MAX_SCORE, noAttributes } from "../progress";

import type { GrowthProgress } from "./types";

import { CLOSE, FLOORS_PER_LEVEL, LAYER, PACE, RANK } from "./balance";
import { emptyRecord } from "./record";

/** The growth of a new playthrough. */
export function newGrowth(): GrowthProgress {
	return {
		layers: [],
		skills: [],
		choices: [],
		record: emptyRecord(),
		secrets: [],
		mission: { state: "open", tries: 0 },
		asked: [],
	};
}

/**
 * The growth of a playthrough saved before levels existed: the first level, with its scores as the
 * layer in progress. Its record starts now, so it promises nothing about what came before.
 */
export function growthOfOldSave(): GrowthProgress {
	return { ...newGrowth(), record: { ...emptyRecord(), isWhole: false } };
}

/** The character's level, from 1. */
export function levelOf({ layers }: GrowthProgress): number {
	return layers.length + 1;
}

/** What a point of a level's layer is worth, in points of the first level. */
export function layerWorth(level: number): number {
	return LAYER.growth ** (level - 1);
}

/** The points every attribute has just for reaching a level. */
export function levelBonus(level: number): number {
	return LAYER.bonus * (layerWorth(level) - 1);
}

/** Adds the scores of a layer to what the ones before are worth. */
function addLayer(worth: Attributes, layer: Attributes, each: number): void {
	for (let name of ATTRIBUTES) worth[name] += layer[name] * each;
}

/**
 * Every layer and the bonus of the level added up, in points of the first level. On the first level it is
 * the scores themselves.
 */
export function worthOf(growth: GrowthProgress, attributes: Attributes): Attributes {
	let worth = noAttributes();
	let bonus = levelBonus(levelOf(growth));
	for (let name of ATTRIBUTES) worth[name] = bonus;
	for (let [index, layer] of growth.layers.entries()) addLayer(worth, layer, layerWorth(index + 1));
	addLayer(worth, attributes, layerWorth(levelOf(growth)));
	return worth;
}

/**
 * The scores for whatever multiplies a power that already grew with the level, such as a blessing. The
 * first level reads its own scores, and each one after adds a similar amount.
 */
export function masteryOf(growth: GrowthProgress, attributes: Attributes): Attributes {
	let mastery = worthOf(growth, attributes);
	for (let name of ATTRIBUTES) {
		let points = mastery[name];
		if (points > MAX_SCORE) mastery[name] = MAX_SCORE * (1 + Math.log(points / MAX_SCORE));
	}
	return mastery;
}

/** A foe, as far as learning from it goes. */
export interface Teacher {
	floor: number;
	isStrong?: boolean;
	isBoss?: boolean;
}

/**
 * The share of its experience a foe still gives: all of it from the character's own floors down, less the
 * further above them it lives, and none a whole level above.
 */
export function experienceShare(level: number, { floor, isBoss, isStrong }: Teacher): number {
	let rank = (floor - 1) / FLOORS_PER_LEVEL;
	if (isStrong === true) rank += RANK.strong;
	if (isBoss === true) rank += RANK.boss;
	return Math.min(1, Math.max(0, 1 - (level - 1 - rank)));
}

/** How fast a level learns, against the first one. */
export function paceOf(level: number): number {
	return 1 / (1 + PACE * (level - 1));
}

/** The experience left pending by something worth an amount, after the level and who taught it. */
export function learned(growth: GrowthProgress, amount: number, teacher: Teacher): number {
	let level = levelOf(growth);
	return amount * experienceShare(level, teacher) * paceOf(level);
}

/** The first floor of the stratum a level opens. */
export function firstFloorOf(level: number): number {
	return FLOORS_PER_LEVEL * (level - 1) + 1;
}

/**
 * The deepest floor the Guild lets the character reach. The floors a playthrough had already reached
 * stay open, so one from before levels keeps everything it had.
 */
export function deepestAllowed(level: number, deepest = 0): number {
	return Math.max(FLOORS_PER_LEVEL * level, deepest);
}

/** What a prayer did to an attribute, in letters. */
export interface Written {
	attribute: Attribute;
	before: string;
	after: string;
	/** Whether the letter changed. */
	isNewLetter: boolean;
	/** Whether the next letter is close, which the god says. */
	isClose: boolean;
}

/** What a prayer wrote, with only the attributes that grew. */
export function written(before: Attributes, after: Attributes): Written[] {
	return ATTRIBUTES.filter((name) => after[name] > before[name]).map((attribute) => {
		let letters = { before: letterFor(before[attribute]), after: letterFor(after[attribute]) };
		return {
			attribute,
			...letters,
			isNewLetter: letters.before !== letters.after,
			isClose: letters.after !== "S" && after[attribute] % 100 >= CLOSE,
		};
	});
}
