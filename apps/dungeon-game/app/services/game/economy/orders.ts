/**
 * Pieces made to measure, with their type, their material and some of their properties chosen beforehand. The
 * commissions of an older save are finished with it, and so are the pieces the cheats make.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { EffectId, Equipment, Property, Rarity } from "../types";

import { EFFECT_AMOUNTS, LEVEL_POWER, RARITY } from "../balance";
import { isCounted, powersFor } from "../loot";

import type { CommissionRequest } from "./state";

import { WORKMANSHIP } from "./balance";

/** The rarities a piece made to measure can have; the ones above are only found in the dungeon. */
export const MADE = ["common", "uncommon", "rare", "epic"] as const satisfies ReadonlyArray<Rarity>;

/** The rarity a piece with a number of properties has. */
export function rarityOf(properties: number): Rarity {
	return MADE.find((rarity) => properties <= RARITY[rarity].properties.to) ?? "epic";
}

/** The piece a request asks for, whole and with some properties. */
function pieceOf(id: string, request: CommissionRequest, properties: Property[]): Equipment {
	let { level, material, piece } = request;
	let made = { id, rarity: rarityOf(request.properties), level, properties, unique: null };
	if (piece.type === "accessory") return { ...made, ...piece };
	return { ...made, ...piece, material: material ?? "iron", condition: 1 };
}

/** A property worked into a piece, a little better than what is found for the same floor. */
function workInto(effect: EffectId, level: number, share: number): Property {
	if (isCounted(effect)) return { effect, amount: EFFECT_AMOUNTS[effect] };
	let amount = EFFECT_AMOUNTS[effect] * (1 + (level - 1) * LEVEL_POWER) * share;
	return { effect, amount: Math.round(amount * 100) / 100 };
}

/** Makes the piece of an order: the properties chosen, and the rest by chance. An id always gives the same piece. */
export function makeOrder(seed: number, id: string, request: CommissionRequest): Equipment {
	let random = createRandom(seed).derive(`commission-${id}`);
	let { chosen, level, piece, properties } = request;
	let others = random.shuffle(powersFor(piece).filter((effect) => !chosen.includes(effect)));
	let effects = [...chosen, ...others].slice(0, properties);
	let { from, to } = WORKMANSHIP;
	return pieceOf(
		id,
		request,
		effects.map((effect) => workInto(effect, level, random.int(from, to) / 100)),
	);
}
