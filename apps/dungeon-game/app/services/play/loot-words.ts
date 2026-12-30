/**
 * What the game says about the things the character finds and wears: what went in the bag, what found no
 * room, what was put on, what broke and what would stay below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { GameEvent, GearKind, Item, Progress } from "~/app/services/game/types";

import { isEquipment, staysBroken } from "~/app/services/game/items";

import { itemName, rankedName } from "./items";

/** The texts about a piece of gear that is about to break, and about one that broke. */
const GEAR_NOTICES = {
	worn: { sword: "wornSword", armor: "wornArmor", shield: "wornShield" },
	lost: { sword: "lostSword", armor: "lostArmor", shield: "lostShield" },
} as const satisfies Record<string, Record<GearKind, string>>;

/** Writes a notice in the language in use. */
type Text = (t: I18n["t"]) => string;

/** What was picked up, each thing with its rank, and what a gem is for until the smith explains it. */
export function lootText(
	t: I18n["t"],
	items: ReadonlyArray<Item>,
	{ knowsGems }: Pick<Progress, "knowsGems">,
): string {
	let list = items.map((item) => rankedName(t, item));
	let looted = t("belongings.notices.looted", { list: list.join(", ") });
	let isNews = !knowsGems && items.some(({ type }) => type === "gem");
	return isNews ? `${looted} ${t("gems.first")}` : looted;
}

/** How a piece fares: about to break, broken for a smith to mend, or lost for good. */
function gearNotice(kind: "lost" | "worn", { item, piece }: GameEvent): Text | null {
	if (kind === "lost" && item !== undefined && isEquipment(item) && staysBroken(item)) {
		return (t) => t("belongings.notices.broken", { item: itemName(t, item) });
	}
	if (piece !== undefined) return (t) => t(`notices.${GEAR_NOTICES[kind][piece]}`);
	if (item === undefined) return null;
	return (t) => t(`belongings.notices.${kind}`, { item: itemName(t, item) });
}

/** The words for what happened to a thing of the character's, or null for any other event. */
export function lootNotice(event: GameEvent): Text | null {
	let { count = 0, item, kind, left } = event;
	if (kind === "worn" || kind === "lost") return gearNotice(kind, event);
	if (kind === "full" && item === undefined) return (t) => t("belongings.notices.pouchFull");
	if (item === undefined) return null;
	switch (kind) {
		case "full":
			return (t) => t("belongings.notices.full", { item: itemName(t, item) });
		case "left-behind":
			return (t) => t("belongings.notices.leaving", { count, item: rankedName(t, item) });
		case "dressed":
			if (left === undefined) {
				return (t) => t("belongings.notices.dressed", { item: itemName(t, item) });
			}
			return (t) =>
				t("belongings.notices.dressedOver", { item: itemName(t, item), left: itemName(t, left) });
		default:
			return null;
	}
}
