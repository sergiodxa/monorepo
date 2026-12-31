/**
 * The 16-pixel icon of everything the character can own, by kind and material, and the frame of each
 * rank. A frame tells its rank by the number of its gems, so it reads the same without its color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Dye } from "~/app/services/game/look";

import { DYES } from "~/app/services/game/look";

import type { Art, Plate } from "./bitmap";
import type { Material } from "./hero";
import type { FocusKind, Metal, WeaponKind } from "./weapons";

import { armorIcon, ICONS } from "./gear";
import { AMULET } from "./loot-icons/amulet";
import { BAG_ICONS } from "./loot-icons/bags";
import { BONE } from "./loot-icons/bone";
import { BOOK } from "./loot-icons/book";
import { BOOTS } from "./loot-icons/boots";
import { BOW } from "./loot-icons/bow";
import { CESTUS } from "./loot-icons/cestus";
import { CHAKRAM } from "./loot-icons/chakram";
import { DAGGER } from "./loot-icons/dagger";
import { EAR } from "./loot-icons/ear";
import { FANG } from "./loot-icons/fang";
import { GEM } from "./loot-icons/gem";
import { GRIMOIRES } from "./loot-icons/grimoires";
import { HAMMER } from "./loot-icons/hammer";
import { HEADBAND } from "./loot-icons/headband";
import { HEAVY_SWORD } from "./loot-icons/heavy-sword";
import { HIDE } from "./loot-icons/hide";
import { HORN } from "./loot-icons/horn";
import { MASK } from "./loot-icons/mask";
import { ORB } from "./loot-icons/orb";
import { REGALIA } from "./loot-icons/regalia";
import { RING } from "./loot-icons/ring";
import { RUNESTONE } from "./loot-icons/runestone";
import { SCEPTER } from "./loot-icons/scepter";
import { SHORT_SWORD } from "./loot-icons/short-sword";
import { SKULL } from "./loot-icons/skull";
import { SLING } from "./loot-icons/sling";
import { SPEAR } from "./loot-icons/spear";
import { STAFF } from "./loot-icons/staff";
import { TRIDENT } from "./loot-icons/trident";
import { WING } from "./loot-icons/wing";

export type { BagSize } from "./loot-icons/bags";
export type { Rarity } from "./loot-icons/rarities";

export { ICON_SIZE } from "./icon-lines";
export { BOW_ICON } from "./loot-icons/bow";
export { FRAME, RARITY_FRAMES } from "./loot-icons/frames";
export { HORN_ICON } from "./loot-icons/horn";
export { RARITIES, RARITY_COLORS } from "./loot-icons/rarities";

/** The icon of something in each metal. */
function inMetals(bitmap: Bitmap<any, any>): Readonly<Record<Metal, Plate>> {
	return {
		iron: { bitmap },
		steel: { bitmap: bitmap.recolor("steel") },
		orichalcum: { bitmap: bitmap.recolor("orichalcum") },
	};
}

/** The icon of each weapon but the long sword, which has one for each metal already. */
const WEAPON_ICONS: Readonly<
	Record<Exclude<WeaponKind, "long-sword">, Readonly<Record<Metal, Plate>>>
> = {
	dagger: inMetals(DAGGER),
	"short-sword": inMetals(SHORT_SWORD),
	"heavy-sword": inMetals(HEAVY_SWORD),
	hammer: inMetals(HAMMER),
	spear: inMetals(SPEAR),
	trident: inMetals(TRIDENT),
	sling: inMetals(SLING),
	chakram: inMetals(CHAKRAM),
	staff: inMetals(STAFF),
	scepter: inMetals(SCEPTER),
	bow: inMetals(BOW),
	cestus: inMetals(CESTUS),
};

/** The icon of a weapon in a metal, the same one each time. */
export function weaponIcon(kind: WeaponKind, metal: Metal): Art {
	return kind === "long-sword" ? ICONS[`sword-${metal}`] : WEAPON_ICONS[kind][metal];
}

/** The icon of every object for spells. */
const FOCUS_ICONS: Readonly<Record<FocusKind, Readonly<Record<Metal, Plate>>>> = {
	book: inMetals(BOOK),
	orb: inMetals(ORB),
	skull: inMetals(SKULL),
	horn: inMetals(HORN),
	runestone: inMetals(RUNESTONE),
	mask: inMetals(MASK),
};

/** The icon of an object for spells in a metal, the same one each time. */
export function focusIcon(kind: FocusKind, metal: Metal): Plate {
	return FOCUS_ICONS[kind][metal];
}

/** The icon of something worn in each material. */
function inMaterials(bitmap: Bitmap<any, any>): Readonly<Record<Material, Plate>> {
	return { ...inMetals(bitmap), iron: { bitmap: bitmap.recolor("iron") }, leather: { bitmap } };
}

/** Where a piece of armor goes. */
export type ArmorSlot = "head" | "body" | "feet";

/** The icon of what is worn away from the body, which takes no paint. */
const WEAR_ICONS = {
	head: inMaterials(HEADBAND),
	feet: inMaterials(BOOTS),
};

/** The breastplate of orichalcum in the metal alone. */
const BARE_REGALIA: Plate = { bitmap: REGALIA };

/** The breastplate of orichalcum in each dye. */
const DYED_REGALIA = Object.fromEntries(
	DYES.map((dye) => [dye, { bitmap: REGALIA.recolor(dye) }]),
) as Readonly<Record<Dye, Plate>>;

/** The icon of a piece of armor. Only the body takes paint. */
export function wearIcon(slot: ArmorSlot, material: Material, paint: Dye | null = null): Art {
	if (slot !== "body") return WEAR_ICONS[slot][material];
	if (material !== "orichalcum") return armorIcon(material, paint);
	return paint === null ? BARE_REGALIA : DYED_REGALIA[paint];
}

/** What a foe can leave of itself. */
export type Part = "wing" | "fang" | "hide" | "ear" | "bone";

/** The icon of everything that has a single look. */
export const LOOT_ICONS = {
	"shield-wood": ICONS["shield-wood"],
	"shield-iron": ICONS["shield-iron"],
	"shield-steel": ICONS["shield-steel"],
	"shield-orichalcum": ICONS["shield-orichalcum"],
	ring: { bitmap: RING },
	amulet: { bitmap: AMULET },
	...GRIMOIRES,
	wing: { bitmap: WING },
	fang: { bitmap: FANG },
	hide: { bitmap: HIDE },
	ear: { bitmap: EAR },
	bone: { bitmap: BONE },
	...BAG_ICONS,
	coin: ICONS.coin,
	crystal: ICONS.crystal,
	gem: { bitmap: GEM },
	potion: ICONS.potion,
	mana: ICONS.mana,
	stamina: ICONS.stamina,
	stone: ICONS.stone,
} as const satisfies Record<string, Art>;
