/**
 * The sword and the shield in each material, as the character holds them, and the icons the menus
 * show for every piece, the money and what the belt carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Dye, Skin } from "~/app/services/game/look";
import type { GearMaterials } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid } from "./sprite";

import { rowsOf } from "./bitmap";
import { BREASTPLATE_ICON } from "./gear/icons/breastplate";
import { COIN_ICON } from "./gear/icons/coin";
import { CRYSTAL_ICON } from "./gear/icons/crystal";
import { FIST_ICON } from "./gear/icons/fist";
import { GREAT_SWORD_ICON } from "./gear/icons/great-sword";
import { IRON_SHIELD_ICON } from "./gear/icons/iron-shield";
import { JERKIN_ICON } from "./gear/icons/jerkin";
import { MANA_POTION_ICON } from "./gear/icons/mana";
import { ORICHALCUM_SHIELD_ICON } from "./gear/icons/orichalcum-shield";
import { POTION_ICON } from "./gear/icons/potion";
import { STAMINA_POTION_ICON } from "./gear/icons/stamina";
import { STEEL_SHIELD_ICON } from "./gear/icons/steel-shield";
import { STONE_ICON } from "./gear/icons/stone";
import { SUIT_ICON } from "./gear/icons/suit";
import { SWORD_ICON } from "./gear/icons/sword";
import { WOOD_SHIELD_ICON } from "./gear/icons/wood-shield";
import { IRON_SHIELD } from "./gear/shields/iron";
import { ORICHALCUM_SHIELD } from "./gear/shields/orichalcum";
import { STEEL_SHIELD } from "./gear/shields/steel";
import { WOOD_SHIELD } from "./gear/shields/wood";
import { IRON_LONG_SWORD } from "./weapons/long-sword/iron";
import { ORICHALCUM_LONG_SWORD } from "./weapons/long-sword/orichalcum";
import { STEEL_LONG_SWORD } from "./weapons/long-sword/steel";

export { POTION_COLORS } from "./gear/bottle";

/** What a shield is made of. */
export type ShieldMaterial = GearMaterials["shield"] | "orichalcum";

/** The long sword in each material, point up. All reach as far, and each has its own guard. */
export const SWORDS = {
	iron: IRON_LONG_SWORD,
	steel: STEEL_LONG_SWORD,
	orichalcum: ORICHALCUM_LONG_SWORD,
} as const satisfies Record<GearMaterials["sword"], Bitmap<any, any>>;

/** The shield in each material, from the front: round planks, a riveted plate, a kite and a winged one. */
export const SHIELDS = {
	wood: WOOD_SHIELD,
	iron: IRON_SHIELD,
	steel: STEEL_SHIELD,
	orichalcum: ORICHALCUM_SHIELD,
} as const satisfies Record<ShieldMaterial, Bitmap<any, any>>;

/** The rows of a bitmap whose colors are named with one letter, which are the keys of its rows. */
function lettersOf(bitmap: Bitmap<any, any>): Grid {
	return rowsOf(bitmap, Object.fromEntries(Object.keys(bitmap.colors).map((key) => [key, key])));
}

/** An icon as rows and colors, for whoever still puts icons together from them. */
function written(bitmap: Bitmap<any, any>): Drawing {
	return { grid: lettersOf(bitmap), palette: bitmap.colors };
}

/** The icon of each armor and its rows, which are the same in any paint. */
const ARMORS = {
	leather: { icon: JERKIN_ICON, grid: lettersOf(JERKIN_ICON) },
	iron: { icon: BREASTPLATE_ICON, grid: lettersOf(BREASTPLATE_ICON) },
	steel: { icon: SUIT_ICON, grid: lettersOf(SUIT_ICON) },
} as const satisfies Record<GearMaterials["armor"], unknown>;

/** The icon of an armor, painted in a dye's two colors or in those of its material. */
export function armorIcon(material: GearMaterials["armor"], paint: Dye | null): Drawing {
	let { grid, icon } = ARMORS[material];
	return { grid, palette: icon.recolor(paint ?? "default").colors };
}

/** The rows of the fist, which are the same in any skin. */
const FIST = lettersOf(FIST_ICON);

/** The icon of bare hands, for the place of a sword that is gone. */
export function fistIcon(skin: Skin): Drawing {
	return { grid: FIST, palette: FIST_ICON.recolor(skin).colors };
}

/** Every icon that is the same for all characters, by what it is. */
export const ICONS = {
	"sword-iron": written(SWORD_ICON),
	"sword-steel": written(SWORD_ICON.recolor("steel")),
	"sword-orichalcum": written(GREAT_SWORD_ICON),
	"armor-leather": armorIcon("leather", null),
	"armor-iron": armorIcon("iron", null),
	"armor-steel": armorIcon("steel", null),
	"shield-wood": written(WOOD_SHIELD_ICON),
	"shield-iron": written(IRON_SHIELD_ICON),
	"shield-steel": written(STEEL_SHIELD_ICON),
	"shield-orichalcum": written(ORICHALCUM_SHIELD_ICON),
	coin: written(COIN_ICON),
	crystal: written(CRYSTAL_ICON),
	potion: written(POTION_ICON),
	mana: written(MANA_POTION_ICON),
	stamina: written(STAMINA_POTION_ICON),
	stone: written(STONE_ICON),
} as const satisfies Record<string, Drawing>;
