/**
 * Fills the placeholders of the wiki's texts, so a text can name a number of the engine or a word of the
 * game without copying it: `{{fight.STAMINA.full}}`, `{{percent fight.COMBO.bonus}}`, `{{table skills}}`.
 * One that answers nothing stays as written, for the tests to name it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Language } from "~/app/services/play/language";

import * as fight from "~/app/services/game/balance";
import * as economy from "~/app/services/game/economy/balance";
import * as growth from "~/app/services/game/growth/balance";
import * as magic from "~/app/services/game/magic/balance";
import { AILMENTS } from "~/app/services/game/weapons/effects";
import { HEAVY } from "~/app/services/game/weapons/moves";
import { HITS, NOISE } from "~/app/services/game/weapons/noise";
import * as world from "~/app/services/game/world/balance";

import { FACTS } from "./facts";
import { TABLES } from "./tables";
import { capitalized, WORDS, written } from "./words";

/** What a text can name: the engine's own numbers by where they are, and those worked out from them. */
const NUMBERS = {
	fight,
	economy,
	growth,
	magic,
	world,
	weapons: { AILMENTS, HEAVY, HITS, NOISE },
	facts: FACTS,
};

/** `{{path}}` or `{{format path}}`. */
const PLACEHOLDER = /\{\{(?:(\w+) )?([\w.-]+)\}\}/g;

/** Follows a path of names inside the engine's numbers or the game's words. */
function valueAt(from: unknown, path: string): unknown {
	return path.split(".").reduce<unknown>((value, name) => {
		if (typeof value !== "object" || value === null) return undefined;
		return (value as Record<string, unknown>)[name];
	}, from);
}

/** How each format turns a number into what a player reads. */
const FORMATS: Readonly<Record<string, (value: number) => { value: number; unit: string }>> = {
	/** A share: 0.2 is 20%. */
	percent: (value) => ({ value: value * 100, unit: "%" }),
	/** What a multiplier takes away: 0.75 is 25%. */
	loss: (value) => ({ value: (1 - value) * 100, unit: "%" }),
	/** What a multiplier adds: 1.2 is 20%. */
	gain: (value) => ({ value: (value - 1) * 100, unit: "%" }),
};

/** What a placeholder becomes, or null when it names nothing. */
function answer(format: string | undefined, path: string, language: Language): string | null {
	let words = WORDS[language];
	if (format === "table") return TABLES[path]?.({ words, language }) ?? null;
	if (format === "name" || format === "Name") {
		let name = valueAt(words.game, path);
		if (typeof name !== "string") return null;
		return format === "Name" ? capitalized(name) : name.toLowerCase();
	}
	let value = valueAt(NUMBERS, path);
	if (typeof value !== "number") return null;
	if (format === undefined) return written(value, language);
	let formatted = FORMATS[format]?.(value);
	return formatted === undefined ? null : written(formatted.value, language) + formatted.unit;
}

/** Fills every placeholder of a text in its language. */
export function filled(text: string, language: Language): string {
	return text.replace(PLACEHOLDER, (asked, format: string | undefined, path: string) => {
		return answer(format, path, language) ?? asked;
	});
}

/** The placeholders left in a filled text, which name nothing. */
export function leftIn(text: string): string[] {
	return Array.from(text.matchAll(/\{\{[^}]*\}\}/g), ([placeholder]) => placeholder);
}
