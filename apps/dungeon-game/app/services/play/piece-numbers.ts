/**
 * The numbers of a piece in words, for whoever makes one and wants to know exactly what comes out: how hard
 * it hits or how much it stops, and how much of each of its properties it has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Equipment, Gear, Property } from "~/app/services/game/types";

import { protectionOfItem, statsOf } from "~/app/services/game/items";
import { effectsOfHit } from "~/app/services/game/weapons/effects";

import type { ItemSheet } from "./item-words";

import { propertiesOf, sheetOf } from "./item-words";

/** A number with one decimal at most. */
function short(value: number): number {
	return Math.round(value * 10) / 10;
}

/** A property with how much of it the piece has, in the unit a player reads. */
export function propertyText(t: I18n["t"], property: Property): string {
	let { amount, effect } = property;
	let name = t(`items.effects.${effect}`);
	switch (effect) {
		case "slow":
			return t("cheats.forge.seconds", {
				name,
				count: short(effectsOfHit({}, [property]).slow ?? 0),
			});
		case "burn":
		case "poison":
		case "stun":
		case "area":
			return t("cheats.forge.seconds", { name, count: short(amount) });
		case "explode":
		case "push":
		case "pierce":
		case "luck":
			return t("cheats.forge.share", { name, count: Math.round(amount * 100) });
		case "stamina":
		case "mana":
		case "bounce":
		case "multiply":
			return t("cheats.forge.points", { name, count: short(amount) });
		case "chase":
			return name;
	}
}

/** How hard a piece hits, against the sword everybody starts with, or how strong a hit it stops, or nothing for one that does neither. */
export function strengthText(t: I18n["t"], piece: Equipment): string {
	if (piece.type === "weapon") {
		return t("cheats.forge.power", { count: Math.round((statsOf(piece).power ?? 0) * 100) });
	}
	if (piece.type !== "armor") return "";
	return t("cheats.forge.protection", { count: short(protectionOfItem(piece)) });
}

/** A piece about to be made as the menus tell any other, with its numbers and only what it is by itself. */
export function sheetOfMade(t: I18n["t"], gear: Gear, piece: Equipment): ItemSheet {
	let sheet = sheetOf(t, gear, piece);
	return {
		...sheet,
		facts: `${strengthText(t, piece)} ${sheet.facts}`.trim(),
		properties: propertiesOf(t, piece, { say: (property) => propertyText(t, property) }),
		condition: null,
		better: "",
		worse: "",
		hands: [],
	};
}
