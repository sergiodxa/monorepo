/**
 * The words about a spell that depend on more than its name: what it gains at a level, what it gains
 * next, and what is told when it improves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { KnownSpell } from "~/app/services/game/magic/progress";
import type { SpellEffect, SpellId } from "~/app/services/game/magic/spells";

import { grimoiresOn } from "~/app/services/game/grimoires";
import { nextImprovement } from "~/app/services/game/magic/spells";

/** The name of a spell. */
export function spellName(t: I18n["t"], spell: SpellId): string {
	return t(`magic.spells.${spell}.name`);
}

/** What an effect does to a spell. Each spell has a text for every effect of its improvements. */
export function effectText(t: I18n["t"], spell: SpellId, effect: SpellEffect): string {
	return t(`magic.spells.${spell}.effects.${effect}` as "magic.spells.fireball.effects.burn");
}

/** What a spell gains next and when, or that only its damage grows from here. */
export function nextText(t: I18n["t"], { level, spell }: KnownSpell): string {
	let next = nextImprovement(spell, level);
	if (next === null) return t("magic.complete");
	return t("magic.next", { level: next.level, effect: effectText(t, spell, next.effect) });
}

/** What is told about a spell that just improved. */
export function improvedText(t: I18n["t"], { effect, level = 1, spell }: SpellEvent): string {
	let words = { spell: spellName(t, spell), level };
	if (effect === undefined) return t("magic.improved", words);
	return t("magic.improvedEffect", { ...words, effect: effectText(t, spell, effect) });
}

/**
 * What the keeper of the shop says of the most advanced grimoire that arrives tomorrow, every other day,
 * so whoever waits for a branch knows when to come back. Null on the days they only greet.
 */
export function bookWord(t: I18n["t"], { progress, seed }: Pick<Game, "progress" | "seed">) {
	if (progress.day % 2 === 1) return null;
	let today = grimoiresOn(seed, progress, progress.day).map(({ spell }) => spell);
	let arriving = grimoiresOn(seed, progress, progress.day + 1);
	let book = arriving.filter(({ spell }) => !today.includes(spell)).at(-1);
	return book === undefined ? null : t("magic.tomorrow", { spell: spellName(t, book.spell) });
}
