/**
 * What the gear of a playthrough looks like on the character: the material of every piece worn, so the
 * figure always wears what the slots hold. A mythic piece stays in its slot, and in sight, fully worn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArmorItem, Gear, Material, WeaponItem } from "~/app/services/game/types";
import type { Material as Stuff, Outfit } from "~/resources/art/hero";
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

/** What a slot of armor is seen in, or null while it is empty. */
function wornAs(piece: ArmorItem | null): Stuff | null {
	return piece === null ? null : stuffOf(piece.material);
}

/** The clothes, the headband and the hands of a character with this gear. */
export function outfitOf(gear: Gear): Outfit {
	let { body, feet, head } = gear;
	let both = twoHanderOf(gear);
	return {
		head: wornAs(head),
		body: wornAs(body),
		feet: wornAs(feet),
		hands: both?.weapon === "cestus" ? stuffOf(both.material) : null,
	};
}
