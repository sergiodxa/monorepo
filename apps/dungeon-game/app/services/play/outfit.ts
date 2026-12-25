/**
 * What the gear of a playthrough looks like on the character: the material of every piece worn, or the look
 * of its own a trophy has, so the
 * figure always wears what the slots hold. A mythic piece stays in its slot, and in sight, fully worn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArmorItem, Gear, Material, WeaponItem } from "~/app/services/game/types";
import type { Material as Stuff, Outfit } from "~/resources/art/hero";
import type { WornTrophy } from "~/resources/art/trophies";
import type { Metal } from "~/resources/art/weapons";

import { twoHanderOf } from "~/app/services/game/gear";

/** The closest material clothes are drawn in. */
function stuffOf(material: Material): Stuff {
	return material === "wood" ? "leather" : material;
}

/** The metal a weapon is drawn in; the plainest one stands for wood and leather. */
export function metalOf({ material }: Pick<WeaponItem, "material">): Metal {
	return material === "wood" || material === "leather" ? "iron" : material;
}

/** What a piece is seen in: the look of its own a trophy has, or its material; null for an empty slot. */
function wornAs<Look extends WornTrophy>(
	piece: ArmorItem | WeaponItem | null,
	trophy: Look,
): Stuff | Look | null {
	if (piece === null) return null;
	return piece.unique === trophy ? trophy : stuffOf(piece.material);
}

/** The clothes, the headband and the hands of a character with this gear. */
export function outfitOf(gear: Gear): Outfit {
	let { body, feet, head } = gear;
	let both = twoHanderOf(gear);
	return {
		head: wornAs(head, "asterion"),
		body: wornAs(body, "mantle"),
		feet: feet === null ? null : stuffOf(feet.material),
		hands: both?.weapon === "cestus" ? wornAs(both, "gleipnir") : null,
	};
}
