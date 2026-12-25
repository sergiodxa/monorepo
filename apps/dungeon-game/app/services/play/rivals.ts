/**
 * The rivals in words: what each one holds, what a notice says after a fall and at each meeting, and what
 * the town tells of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Holding, Rival, RivalNews } from "~/app/services/game/rivals/state";
import type { PersonId, Progress } from "~/app/services/game/types";

import { ADVENTURERS } from "~/app/services/game/economy/state";
import { RIVALS } from "~/app/services/game/rivals/balance";

import { wordsOf } from "./economy/news";
import { itemName } from "./items";

/** How many neighbors there are, one of whom talks about the rivals each day. */
const NEIGHBORS = 6;

/** What a rival holds, as the end of a sentence, such as `your Iron long sword and part of your crystals`. */
export function goodsText(t: I18n["t"], { count, items }: Holding): string {
	let goods = items.map((item) => t("rivals.piece", { item: itemName(t, item) }));
	if (count > 0) goods.push(t("rivals.crystals"));
	let last = goods.pop() ?? "";
	return goods.length === 0 ? last : t("rivals.and", { first: goods.join(", "), last });
}

/** Everything a sentence about a rival may need. */
function detailsOf(t: I18n["t"], { floor, holds, name, rank, species }: RivalNews) {
	return { floor, name, rank, goods: goodsText(t, holds), ...wordsOf(t, species) };
}

/** What a rescue tells of the foe that won: what it took, and which rival went away because of it. */
export function nemesisText(t: I18n["t"], news: RivalNews): string {
	let { gone, holds, rank } = news;
	let hasTaken = holds.count > 0 || holds.items.length > 0;
	let again = hasTaken ? ("again" as const) : ("still" as const);
	let told = t(`rivals.${rank === 1 ? "stays" : again}`, detailsOf(t, news));
	return gone === undefined ? told : `${told} ${t("rivals.gone", gone)}`;
}

/** What a notice says as a rival recognizes the character, or gives back what it held. */
export function rivalText(t: I18n["t"], moment: "met" | "beaten", news: RivalNews): string {
	return t(`rivals.${moment}`, detailsOf(t, news));
}

/** The journal's words about a rival. */
export function rivalPage(t: I18n["t"], rival: Rival): string {
	return t("rivals.journal.about", detailsOf(t, rival));
}

/**
 * The rival somebody of the town talks about today, or null when they have none in mind: any adventurer
 * does, and one neighbor each day, who tell of another rival on the next.
 */
export function rivalKnownBy(person: PersonId, { day, rivals }: Progress): Rival | null {
	let isTeller =
		ADVENTURERS.some((id) => id === person) || person === `neighbor-${1 + (day % NEIGHBORS)}`;
	return isTeller ? (rivals.waiting[day % Math.max(1, rivals.waiting.length)] ?? null) : null;
}

/** What somebody of the town says of a rival. */
export function gossipText(t: I18n["t"], person: PersonId, rival: Rival): string {
	let isFeared = rival.rank === RIVALS.ranks.length;
	let own = person.startsWith("neighbor") ? ("neighbor" as const) : ("adventurer" as const);
	return t(`rivals.town.${isFeared ? "feared" : own}`, detailsOf(t, rival));
}
