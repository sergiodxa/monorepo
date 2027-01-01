/**
 * What the player reads of a game to know which one it is: how far its character got and the god they follow.
 * The list shows it line by line, and the questions about one game say it in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { levelOf } from "../game/growth/layers";

import type { Kept } from "./slots";

import { isOpenable } from "./slots";

/** The level, the god and the day of a game, or nothing for one that cannot be opened. */
export function factsOf(t: I18n["t"], kept: Kept): string[] {
	if (!isOpenable(kept)) return [];
	let { day, god, growth } = kept.progress;
	return [
		t("growth.level", { level: levelOf(growth) }),
		god === null ? t("games.godless") : t(`gods.${god}.name`),
		t("games.day", { day }),
	];
}

/** Something to say about one game, after what tells it from the others. */
export function aboutGame(t: I18n["t"], kept: Kept, words: string): string {
	return [...factsOf(t, kept).map((fact) => `${fact}.`), words].join(" ");
}
