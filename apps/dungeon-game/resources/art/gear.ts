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

import type { Plate } from "./bitmap";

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

/** The icon of each armor, which a dye paints. */
const ARMORS = { leather: JERKIN_ICON, iron: BREASTPLATE_ICON, steel: SUIT_ICON } as const;

/** The icons already painted, by what they are and their paint, so each is drawn from the same bitmap every time. */
const PAINTED = new Map<string, Plate>();

/** The icon kept under a name, painted the first time it is asked for. */
function painted(name: string, paint: () => Bitmap<any, any>): Plate {
	let icon = PAINTED.get(name) ?? { bitmap: paint() };
	PAINTED.set(name, icon);
	return icon;
}

/** The icon of an armor, painted in a dye's two colors or in those of its material. */
export function armorIcon(material: GearMaterials["armor"], paint: Dye | null): Plate {
	let worn = paint ?? ("default" as const);
	return painted(`${material} ${worn}`, () => ARMORS[material].recolor(worn));
}

/** The icon of bare hands, for the place of a sword that is gone. */
export function fistIcon(skin: Skin): Plate {
	return painted(`fist ${skin}`, () => FIST_ICON.recolor(skin));
}

/** Every icon that is the same for all characters, by what it is. */
export const ICONS = {
	"sword-iron": { bitmap: SWORD_ICON },
	"sword-steel": { bitmap: SWORD_ICON.recolor("steel") },
	"sword-orichalcum": { bitmap: GREAT_SWORD_ICON },
	"armor-leather": armorIcon("leather", null),
	"armor-iron": armorIcon("iron", null),
	"armor-steel": armorIcon("steel", null),
	"shield-wood": { bitmap: WOOD_SHIELD_ICON },
	"shield-iron": { bitmap: IRON_SHIELD_ICON },
	"shield-steel": { bitmap: STEEL_SHIELD_ICON },
	"shield-orichalcum": { bitmap: ORICHALCUM_SHIELD_ICON },
	coin: { bitmap: COIN_ICON },
	crystal: { bitmap: CRYSTAL_ICON },
	potion: { bitmap: POTION_ICON },
	mana: { bitmap: MANA_POTION_ICON },
	stamina: { bitmap: STAMINA_POTION_ICON },
	stone: { bitmap: STONE_ICON },
} as const satisfies Record<string, Plate>;
