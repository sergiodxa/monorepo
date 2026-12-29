/**
 * What the gear of a playthrough looks like on the character: the material of every piece worn, or the look
 * of its own it has, so the figure always wears what the slots hold. A mythic piece stays in its slot, and in sight, fully worn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArmorItem, Gear, Material, WeaponItem } from "~/app/services/game/types";
import type { Material as Stuff, Outfit } from "~/resources/art/hero";
import type { Metal } from "~/resources/art/weapons";

import { twoHanderOf } from "~/app/services/game/gear";
import { BODIES, FEET, HANDS, HEADS } from "~/resources/art/attire/index";

/** The closest material clothes are drawn in. */
function stuffOf(material: Material): Stuff {
	return material === "wood" ? "leather" : material;
}

/** The metal a weapon is drawn in; the plainest one stands for wood and leather. */
export function metalOf({ material }: Pick<WeaponItem, "material">): Metal {
	return material === "wood" || material === "leather" ? "iron" : material;
}

/** What a piece is seen in: the look of its own it has among some, or its material; null for an empty slot. */
function wornAs<Look extends string>(
	piece: ArmorItem | WeaponItem | null,
	looks: ReadonlyArray<Look>,
): Stuff | Look | null {
	if (piece === null) return null;
	return looks.find((look) => look === piece.unique) ?? stuffOf(piece.material);
}

/** The ids a table of looks has. */
function idsOf<Look extends string>(looks: Readonly<Record<Look, unknown>>): Look[] {
	return Object.keys(looks) as Look[];
}

const HEAD_LOOKS = ["asterion" as const, ...idsOf(HEADS)];
const BODY_LOOKS = ["mantle" as const, ...idsOf(BODIES)];
const HAND_LOOKS = ["gleipnir" as const, ...idsOf(HANDS)];
const FEET_LOOKS = idsOf(FEET);

/** The clothes, the headband and the hands of a character with this gear. */
export function outfitOf(gear: Gear): Outfit {
	let { body, feet, head } = gear;
	let both = twoHanderOf(gear);
	return {
		head: wornAs(head, HEAD_LOOKS),
		body: wornAs(body, BODY_LOOKS),
		feet: wornAs(feet, FEET_LOOKS),
		hands: both?.weapon === "cestus" ? wornAs(both, HAND_LOOKS) : null,
	};
}
