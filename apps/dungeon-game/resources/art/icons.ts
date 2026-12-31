/**
 * The icons of the menus: the picture of each item, with an armor in the paint it wears, the
 * hammer that stands for a repair, and the coin and the crystal small enough for a line of text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye } from "~/app/services/game/look";
import type { GearMaterials } from "~/app/services/game/types";

import type { Art } from "./bitmap";

import { armorIcon, ICONS } from "./gear";
import { HAMMER } from "./icons/hammer";
import { SMALL_COIN } from "./icons/small-coin";
import { SMALL_CRYSTAL } from "./icons/small-crystal";

/** What is counted, small enough to stand in a line of text. */
export const TOKENS = { coin: SMALL_COIN, crystal: SMALL_CRYSTAL } as const;

/** The icon of a repair, kept so a window shows the same one each time. */
const REPAIR: Art = { bitmap: HAMMER };

/** Something with an icon. */
export type Item = keyof typeof ICONS | "hammer";

/** The armor each icon shows, for the ones that can be painted. */
const ARMORS: Readonly<Partial<Record<Item, GearMaterials["armor"]>>> = {
	"armor-leather": "leather",
	"armor-iron": "iron",
	"armor-steel": "steel",
};

/** The drawing of an item, with an armor in its paint. */
export function drawingOf(item: Item, paint: Dye | null): Art {
	if (item === "hammer") return REPAIR;
	let armor = ARMORS[item];
	return armor === undefined ? ICONS[item] : armorIcon(armor, paint);
}
