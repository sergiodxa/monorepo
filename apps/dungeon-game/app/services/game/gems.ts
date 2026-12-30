/**
 * The gems of the dungeon: what each step up in rarity asks for and offers, and taking it. It never fails.
 * The offer comes from the seed and the piece, so it is the same however often the player looks at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { createRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";

import type { EffectId, Equipment, Item, Progress, Property, Rarity } from "./types";

import { GEMS, RARITY } from "./balance";
import { findItem, takeItem } from "./inventory";
import { isEquipment } from "./items";
import { movedTo, powersFor, propertyAt, rollLuck } from "./loot";

/** The rarity each one becomes with gems. The rest are as far as gems take a piece. */
const NEXT: Readonly<Partial<Record<Rarity, keyof typeof GEMS.cost>>> = {
	common: "uncommon",
	uncommon: "rare",
	rare: "epic",
};

/**
 * Why a piece could not be improved: it is not at hand, a foe is awake, there are not enough gems, it is
 * already as good as gems make it, or none of the properties offered was chosen.
 */
export type GemReason = "missing" | "danger" | "gems" | "current" | "choice";

/** A piece that was not improved, which spends nothing. */
export class GemError extends Error {
	/** What stood in the way. */
	readonly reason: GemReason;

	/** @param reason - What stood in the way. */
	constructor(reason: GemReason) {
		super(`The piece could not be improved: ${reason}`);
		this.name = "GemError";
		this.reason = reason;
	}
}

/** What gems would do to a piece now. */
export interface Improvement {
	/** The rarity it would have, which is its own when only its floor changes. */
	rarity: Rarity;
	/** The floor it would be made for: the deepest one reached, or its own when that is deeper. */
	level: number;
	/** The gems it takes. */
	cost: number;
	/** The properties to pick one from; empty when only its floor changes. */
	choices: Property[];
	/** The properties that come whatever is picked, so the piece has the fewest its new rarity ever does. */
	sure: Property[];
}

/** The gems in the bag. */
export function gemsIn({ bag }: Pick<Progress, "bag">): number {
	return bag.items.reduce((sum, item) => (item.type === "gem" ? sum + item.count : sum), 0);
}

/**
 * What gems would do to a piece, or null when they have nothing left to give it. Every step adds one
 * property to pick, and the ones a rarity asks for besides are told before picking.
 */
export function improvementOf(
	seed: number,
	{ deepest }: Pick<Progress, "deepest">,
	item: Item,
): Improvement | null {
	if (!isEquipment(item)) return null;
	let level = Math.max(1, item.level, deepest);
	let next = NEXT[item.rarity];
	if (next === undefined) {
		if (level === item.level) return null;
		return { rarity: item.rarity, level, cost: GEMS.update, choices: [], sure: [] };
	}
	let random = createRandom(seed).derive(`gem-${item.id}-${next}`);
	let has = new Set<EffectId>(item.properties.map(({ effect }) => effect));
	let offered = random
		.shuffle(powersFor(item))
		.map((effect) => ({ effect, luck: rollLuck(random) }))
		.filter(({ effect }) => !has.has(effect))
		.map(({ effect, luck }) => propertyAt(effect, level, luck));
	let place = random.int(0, offered.length);
	if (!has.has("luck")) offered.splice(place, 0, propertyAt("luck", level, 1));
	let missing = Math.max(0, RARITY[next].properties.from - item.properties.length - 1);
	return {
		rarity: next,
		level,
		cost: GEMS.cost[next],
		choices: offered.slice(0, GEMS.choices),
		sure: offered.slice(GEMS.choices, GEMS.choices + missing),
	};
}

/**
 * Improves a piece worn or in the bag, and spends the gems. Its other properties grow to the new floor with
 * it. It keeps what it was before its first gem, which is what its price goes by.
 *
 * @param pick - The property chosen, or null for a piece whose floor is all that changes.
 */
export function improve(
	seed: number,
	progress: Progress,
	id: string,
	{ isCalm = true, pick }: { isCalm?: boolean; pick: EffectId | null },
): Result<Equipment, GemError> {
	let found = findItem(progress, id);
	let isAtHand = found !== null && !("store" in found.place && found.place.store === "chest");
	if (found === null || !isAtHand || !isEquipment(found.item)) {
		return failure(new GemError("missing"));
	}
	if (!isCalm) return failure(new GemError("danger"));
	let { item } = found;
	let step = improvementOf(seed, progress, item);
	if (step === null) return failure(new GemError("current"));
	if (gemsIn(progress) < step.cost) return failure(new GemError("gems"));
	let picked = step.choices.filter(({ effect }) => effect === pick);
	if (step.choices.length > 0 && picked.length === 0) return failure(new GemError("choice"));
	takeItem(progress, "bag", "gem", step.cost);
	let grown = item.properties.map((one) => movedTo(one, item.level, step.level));
	item.before ??= { rarity: item.rarity, level: item.level };
	item.rarity = step.rarity;
	item.level = step.level;
	item.properties = [...grown, ...picked, ...step.sure];
	return success(item);
}
