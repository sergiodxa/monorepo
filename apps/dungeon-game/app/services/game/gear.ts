/**
 * What the character wears and carries: the materials of each piece in order, what a new playthrough
 * starts with, and what weight and material change in a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effects } from "./progress";
import type { Belt, Gear, GearKind, GearMaterials, Protection } from "./types";

import { ARMOR, BELT, WEIGHT, WORN_FROM } from "./balance";

/** The pieces of gear, in the order the menus show them. */
export const GEAR_KINDS = ["sword", "armor", "shield"] as const satisfies ReadonlyArray<GearKind>;

/** The materials of each piece, from the starting one to the best. */
export const MATERIALS = {
	sword: ["iron", "steel", "orichalcum"],
	armor: ["leather", "iron", "steel"],
	shield: ["wood", "iron", "steel"],
} as const satisfies { [K in GearKind]: ReadonlyArray<GearMaterials[K]> };

/** The gear of a new character, whole. */
export function startingGear(): Gear {
	return {
		sword: { material: "iron", condition: 1 },
		armor: { material: "leather", condition: 1 },
		shield: { material: "wood", condition: 1 },
	};
}

/** The belt of a new character. */
export function startingBelt(): Belt {
	return { potions: BELT.start, stones: 0, selected: "potion" };
}

/** Whether armor of a material slows the character down. */
export function isHeavy(material: GearMaterials["armor"]): boolean {
	return ARMOR[material].heavy;
}

/** Whether a piece is close to breaking, which the page warns about. */
export function isWorn(condition: number): boolean {
	return condition <= WORN_FROM;
}

/** What the armor worn stops; without any, nothing. */
export function protectionOf({ armor }: Gear): Protection {
	if (armor === null) return { protection: 0, condition: 0 };
	let { protection, wear } = ARMOR[armor.material];
	return { protection, condition: armor.condition, wear };
}

/** The character's effects under the weight of the armor worn. */
export function weigh(effects: Effects, { armor }: Gear): Effects {
	if (armor === null || !isHeavy(armor.material)) return effects;
	return {
		...effects,
		speed: effects.speed * WEIGHT.speed,
		cost: effects.cost * WEIGHT.cost,
		roll: effects.roll * WEIGHT.roll,
	};
}
