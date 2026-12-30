/**
 * How the things the character can own are named and drawn in the menus, in the player's language. Every
 * menu that shows an item asks here, so the same piece reads the same in the bag, a shop or the bank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Dye } from "~/app/services/game/look";
import type { Shape } from "~/app/services/game/loot";
import type { SetMember } from "~/app/services/game/sets/kinds";
import type { Item, Material, WeaponKind } from "~/app/services/game/types";
import type { Drawing } from "~/resources/art/item";
import type en from "~/resources/locales/en";

import { isEquipment } from "~/app/services/game/items";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { isFang } from "~/app/services/game/sets/reforge";
import { focusIcon, LOOT_ICONS, weaponIcon, wearIcon } from "~/resources/art/loot-icons";
import { FANG_ICONS } from "~/resources/art/pieces/fangs";
import { PIECE_ICONS } from "~/resources/art/pieces/icons";
import { SET_ICONS } from "~/resources/art/pieces/sets";
import { TROPHY_ICONS } from "~/resources/art/trophies";

import { spellName } from "./magic-texts";

/** The kinds a piece can be, as its name says them. */
export type PieceKind = keyof typeof en.items.kinds;

/** What kind of piece something is. */
export function kindOf(piece: Shape): PieceKind {
	switch (piece.type) {
		case "weapon":
			return piece.weapon;
		case "focus":
			return piece.focus;
		case "shield":
			return "shield";
		case "armor":
			return piece.slot;
		case "accessory":
			return piece.shape;
	}
}

/** The name of a kind of piece made of something; an accessory, whose material is null, has only its kind. */
export function pieceName(t: I18n["t"], piece: Shape, material: Material | null): string {
	let kind = t(`items.kinds.${kindOf(piece)}`);
	if (material === null) return kind;
	return t("items.made", { kind, material: t(`items.materials.${material}`) });
}

/** The name of an item: its own when it has one, and how many there are of a stack. */
export function itemName(t: I18n["t"], item: Item): string {
	if (item.type === "part") {
		return t("items.stack", { name: t(`items.parts.${item.part}`), count: item.count });
	}
	if (item.type === "gem") return t("gems.name", { count: item.count });
	if (item.type === "grimoire") return t("items.grimoire", { spell: spellName(t, item.spell) });
	if (item.unique !== null) return t(`items.uniques.${item.unique}`);
	return pieceName(t, item, item.type === "accessory" ? null : item.material);
}

/** The name of an item with its rank beside it; only the name for what has none. */
export function rankedName(t: I18n["t"], item: Item): string {
	let name = itemName(t, item);
	if (!isEquipment(item)) return name;
	return t("belongings.notices.found", { item: name, rarity: t(`items.rarities.${item.rarity}`) });
}

/** How rare a piece is and what it does, in a few words; nothing for what is only carried. */
export function qualityText(t: I18n["t"], item: Item): string {
	if (!isEquipment(item)) return "";
	let effects = item.properties.map(({ effect }) => t(`items.effects.${effect}`)).join(", ");
	let rarity = t(`items.rarities.${item.rarity}`);
	return effects === "" ? `${rarity}.` : `${rarity}: ${effects}.`;
}

/** The drawing of a kind of piece made of something. */
export function drawingFor(piece: Shape, material: Material | null): Drawing {
	let stuff = material ?? "iron";
	switch (piece.type) {
		case "weapon":
			return weaponIcon(piece.weapon, stuff === "wood" || stuff === "leather" ? "iron" : stuff);
		case "focus":
			return focusIcon(piece.focus, stuff === "wood" || stuff === "leather" ? "iron" : stuff);
		case "shield": {
			if (stuff === "wood" || stuff === "leather") return LOOT_ICONS["shield-wood"];
			return LOOT_ICONS[`shield-${stuff}`];
		}
		case "armor":
			return wearIcon(piece.slot, stuff === "wood" ? "leather" : stuff);
		case "accessory":
			return LOOT_ICONS[piece.shape];
	}
}

/** The icons of the pieces with a drawing of their own. */
const OWN_ICONS = { ...TROPHY_ICONS, ...PIECE_ICONS, ...SET_ICONS };

/** The drawing of a piece of a set by its name, for one still missing, and the kind the weapon of Tiamat has. */
export function iconOfPiece(piece: SetMember, weapon: WeaponKind = "long-sword"): Drawing {
	if (piece === "tiamat-hand") return FANG_ICONS[weapon];
	return SET_ICONS[piece];
}

/** The drawing of an item, with the armor of the body in the dye it is painted. */
export function iconFor(item: Item, paint: Dye | null = null): Drawing {
	if (item.type === "weapon" && isFang(item)) return FANG_ICONS[item.weapon];
	if (isEquipment(item) && item.unique !== null && Object.hasOwn(OWN_ICONS, item.unique)) {
		return OWN_ICONS[item.unique as keyof typeof OWN_ICONS];
	}
	if (item.type === "armor" && item.slot === "body" && paint !== null) {
		return wearIcon("body", item.material === "wood" ? "leather" : item.material, paint);
	}
	if (item.type === "part") return LOOT_ICONS[item.part];
	if (item.type === "gem") return LOOT_ICONS.gem;
	if (item.type === "grimoire") return LOOT_ICONS[`grimoire-${SPELLBOOK[item.spell].element}`];
	return drawingFor(item, item.type === "accessory" ? null : item.material);
}
