/**
 * Selling several things at once: which of the marked ones can go, what they add up to, and the question
 * that names them before they are gone. Each price is the one of the thing alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { isEquipment } from "~/app/services/game/items";
import { RARITIES } from "~/app/services/game/types";

import type { Offer } from "../trade-offers";

/** How many different things the question names. The rest are counted. */
const NAMED = 8;

/** The marked offers that can go through. One refused, such as a mythic piece, is never among them. */
export function markedOf<T extends Offer>(
	offers: ReadonlyArray<T>,
	marks: ReadonlySet<string>,
): T[] {
	return offers.filter(({ id, reason }) => marks.has(id) && reason === null);
}

/** The coins some offers pay together. */
export function totalOf(offers: ReadonlyArray<Offer>): number {
	return offers.reduce((total, { price }) => total + (price ?? 0), 0);
}

/** How rare what an offer is about is, the most common first. */
function rankOf({ item }: Offer): number {
	return item === undefined || !isEquipment(item) ? -1 : RARITIES.indexOf(item.rarity);
}

/** The names of what is sold, each once with how many there are, the rarest and dearest first. */
export function namesOf(t: I18n["t"], offers: ReadonlyArray<Offer>): string {
	let sorted = [...offers].sort(
		(one, other) => rankOf(other) - rankOf(one) || (other.price ?? 0) - (one.price ?? 0),
	);
	let counts = new Map<string, number>();
	for (let { name } of sorted) counts.set(name, (counts.get(name) ?? 0) + 1);
	let names = [...counts].map(([name, count]) =>
		count === 1 ? name : t("items.stack", { name, count }),
	);
	if (names.length <= NAMED) return names.join(", ");
	let more = t("trade.together.more", { count: names.length - NAMED });
	return `${names.slice(0, NAMED).join(", ")} ${more}`;
}

/** What is asked before several things are gone: all of them, and the coins they add up to. */
export function askTogether(
	t: I18n["t"],
	offers: ReadonlyArray<Offer>,
): { title: string; note: string; confirm: string; cancel: string } {
	return {
		title: t("trade.together.ask", { count: offers.length }),
		note: t("trade.together.askNote", { list: namesOf(t, offers), price: totalOf(offers) }),
		confirm: t("trade.sell"),
		cancel: t("trade.cancel"),
	};
}
