/**
 * The news of the dungeon in words: what an adventurer says of a floor, and what a letter tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { DayNews } from "~/app/services/game/economy/day";
import type { AdventurerId, Letter, Scarcity, Stirring } from "~/app/services/game/economy/state";
import type { GuardSpecies } from "~/app/services/game/foes/bosses";
import type { Return } from "~/app/services/game/foes/fury";
import type { Settled } from "~/app/services/game/older";
import type { Speech } from "~/app/services/game/types";

import { LOAN } from "~/app/services/game/economy/balance";
import { foodOf } from "~/app/services/game/life/chains";

import { itemName } from "../items";

/** What an adventurer says about something stirring on a floor: a wanderer's only day, or never how long the rest will last. */
export function newsText(t: I18n["t"], { floor, kind, since, species }: Stirring): string {
	return t(`economy.news.${kind}`, { day: since, floor, ...wordsOf(t, species) });
}

/** What an adventurer says of a kind the character hunted so much that the rest keeps away, and of what it ate. */
export function scarcityText(t: I18n["t"], { species }: Scarcity): string {
	let [food] = foodOf(species);
	let { many } = wordsOf(t, species);
	if (food === undefined) return t("economy.scarce.alone", { many });
	return t("economy.scarce.fed", { many, food: wordsOf(t, food).many });
}

/** What an adventurer says of a boss that is back, which tells how it fights from half of its life on. */
export function bossText(t: I18n["t"], { floor, isFurious, species }: Return): string {
	return t(`economy.bosses.${species}.${isFurious ? "furious" : "same"}`, { floor });
}

/** What an adventurer says of the last blow a boss waits for. */
export function trophyText(t: I18n["t"], species: GuardSpecies): string {
	return t(`economy.trophies.${species}`);
}

/** What an adventurer says as they bring back a lost piece, or while the bag has no room for it. */
export function returnedText(
	t: I18n["t"],
	friend: AdventurerId,
	{ isWaiting, item }: NonNullable<Speech["returned"]>,
): string {
	return t(`economy.returned.${isWaiting ? "waiting" : friend}`, { item: itemName(t, item) });
}

/** What a letter tells. One about a wanderer is written on the day before it comes. */
export function letterText(t: I18n["t"], { about, day, floor, species }: Letter): string {
	return t(`economy.letters.${about}`, { day: day + 1, floor, ...wordsOf(t, species) });
}

/** What a notice says of something learned in the morning. */
export function noticeText(t: I18n["t"], news: Exclude<DayNews, { kind: "letter" }>): string {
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
		case "missing":
			return t("guildmates.lost.notices.missing", { name: t(`people.${news.who}.name`) });
	}
}

/** What was given back for what an older save had and the game no longer does, and where it waits. */
export function settledText(t: I18n["t"], { coins, pieces }: Settled): string {
	let texts = [
		pieces > 0 ? t("economy.notices.finished", { count: pieces }) : "",
		coins > 0 ? t("economy.notices.partsPaid", { coins }) : "",
	];
	return texts.filter((text) => text !== "").join(" ");
}

/**
 * What a rescue cost, in one sentence: the coins taken from the savings, and all that is owed for this one
 * and any before.
 */
export function rescueText(t: I18n["t"], { debt, paid }: { debt: number; paid: number }): string {
	if (paid > 0 && debt > 0) return t("economy.notices.rescueBoth", { coins: paid, owed: debt });
	if (paid > 0) return t("economy.notices.rescuePaid", { coins: paid });
	return debt > 0 ? t("economy.notices.rescueOwed", { owed: debt }) : "";
}

/** The name of a species as a sentence needs it. */
export function wordsOf(t: I18n["t"], species: Stirring["species"]) {
	return {
		one: t(`economy.species.${species}.one`),
		many: t(`economy.species.${species}.many`),
		gender: t(`economy.species.${species}.gender`),
	};
}
