/**
 * The rivals in words: what each one holds, what a notice says after a fall and at each meeting, and what
 * the town tells of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Holding, Rival, RivalNews } from "~/app/services/game/rivals/state";
import type { Title } from "~/app/services/game/rivals/titles";
import type { PersonId, Progress } from "~/app/services/game/types";

import { ADVENTURERS } from "~/app/services/game/economy/state";
import { RIVALS } from "~/app/services/game/rivals/balance";
import { titleKey } from "~/app/services/game/rivals/titles";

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

/** What a title says of whoever has it. */
export type Titled = Pick<Rival, "floor" | "name" | "species" | "title">;

/** The title of a foe as it goes after its name, or null for one that only has a name. */
export function titleText(t: I18n["t"], { floor, species, title }: Titled): string | null {
	if (title === undefined) return null;
	let { god, goods = "", place } = title;
	let key = `rivals.titles.${titleKey(title, species)}` as "rivals.titles.second.scourge";
	return t(key, {
		floor,
		goods,
		gender: wordsOf(t, species).gender,
		god: god === undefined ? "" : t(`gods.${god}.name`),
		place: place === undefined ? "" : t(`rivals.titles.places.${place}`),
	});
}

/** A title on a line of its own, which begins with a capital. */
export function titleLine(t: I18n["t"], foe: Titled): string | null {
	let title = titleText(t, foe);
	return title === null ? null : title.charAt(0).toLocaleUpperCase() + title.slice(1);
}

/** Writes the titles over the foes. */
export type TitleWriter = (foe: Titled) => string | null;

/** The writers of each translator, which keep every title they wrote. */
const WRITERS = new WeakMap<I18n["t"], TitleWriter>();

/** What writes the titles in a language, cheap enough to ask on every frame. */
export function titleWriter(t: I18n["t"]): TitleWriter {
	let writer = WRITERS.get(t);
	if (writer !== undefined) return writer;
	let written = new WeakMap<Title, string | null>();
	let write: TitleWriter = (foe) => {
		if (foe.title === undefined) return null;
		let line = written.get(foe.title) ?? titleLine(t, foe);
		written.set(foe.title, line);
		return line;
	};
	WRITERS.set(t, write);
	return write;
}

/** A foe by its name and its title, as the end of what is said. */
export function calledText(t: I18n["t"], foe: Titled): string {
	let title = titleText(t, foe);
	return title === null ? foe.name : t("rivals.called", { name: foe.name, title });
}

/** Everything a sentence about a rival may need. */
function detailsOf(t: I18n["t"], news: RivalNews) {
	let { floor, holds, name, rank, species } = news;
	let title = titleText(t, news);
	return {
		floor,
		name,
		rank,
		title: title ?? "",
		who: title === null ? name : t("rivals.titled", { name, title }),
		goods: goodsText(t, holds),
		...wordsOf(t, species),
	};
}

/** What a rescue tells of the foe that won: what it took, and which rival went away because of it. */
export function nemesisText(t: I18n["t"], news: RivalNews): string {
	let { gone, hasGrown = false, holds, rank } = news;
	let again = hasGrown ? ("again" as const) : ("still" as const);
	let details = detailsOf(t, news);
	let told = [t(`rivals.${rank === 1 ? "stays" : again}`, details)];
	if (hasGrown && (holds.count > 0 || holds.items.length > 0)) told.push(t("rivals.took", details));
	if (gone !== undefined) told.push(t("rivals.gone", gone));
	return told.join(" ");
}

/** What a notice says as a rival recognizes the character. */
export function metText(t: I18n["t"], news: RivalNews): string {
	return t("rivals.met", detailsOf(t, news));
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
