/**
 * The news of the dungeon in words: what an adventurer says of a floor, and what a letter tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { DayNews } from "~/app/services/game/economy/day";
import type { Letter, Stirring } from "~/app/services/game/economy/state";

import { LOAN } from "~/app/services/game/economy/balance";

/** What an adventurer says about something stirring on a floor. It never tells how long it will last. */
export function newsText(t: I18n["t"], { floor, kind, species }: Stirring): string {
	return t(`economy.news.${kind}`, { floor, ...wordsOf(t, species) });
}

/** What a letter tells. */
export function letterText(t: I18n["t"], { about, floor, species }: Letter): string {
	return t(`economy.letters.${about}`, { floor, ...wordsOf(t, species) });
}

/** What a notice says of something learned in the morning. */
export function noticeText(t: I18n["t"], news: DayNews): string {
	switch (news.kind) {
		case "paid":
			return news.left === 0
				? t("economy.notices.settled")
				: t("economy.notices.paid", { coins: news.coins, left: news.left });
		case "missed": {
			let isLast = news.loan === "equipment" && news.missed === LOAN.patience - 1;
			return t(`economy.notices.${isLast ? "lastChance" : "missed"}`, { coins: news.coins });
		}
		case "seized":
			return t("economy.notices.seized");
		case "ready":
			return t("economy.notices.ready", { name: t(`economy.keepers.${news.artisan}.name`) });
		case "letter":
			return t("economy.notices.letter", { name: t(`people.${news.letter.from}.name`) });
	}
}

/** What a rescue cost: the coins taken from the savings, and all that is owed for this one and any before. */
export function rescueText(t: I18n["t"], { debt, paid }: { debt: number; paid: number }): string {
	return [
		paid > 0 ? t("economy.notices.rescuePaid", { coins: paid }) : "",
		debt > 0 ? t("economy.notices.rescueOwed", { owed: debt }) : "",
	]
		.filter((text) => text !== "")
		.join(" ");
}

/** The name of a species as a sentence needs it. */
function wordsOf(t: I18n["t"], species: Stirring["species"]) {
	return {
		one: t(`economy.species.${species}.one`),
		many: t(`economy.species.${species}.many`),
		gender: t(`economy.species.${species}.gender`),
	};
}
