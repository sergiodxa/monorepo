/**
 * How a hit that does better or worse than usual is told: the word over the foe in the player's
 * language, and the color each verdict has wherever it appears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { GameEvent } from "~/app/services/game/types";
import type { Verdict } from "~/app/services/game/weaknesses";

/** The word of each verdict. */
export type VerdictNames = Readonly<Record<Verdict, string>>;

/** The color of each verdict: warm for what works, gray for what barely does, cold for what never will. */
export const VERDICT_COLORS: Readonly<Record<Verdict, string>> = {
	weak: "#ffb03c",
	resists: "#b8b4d0",
	immune: "#8fa8ff",
};

/** The verdict each event tells. */
const TOLD: Readonly<Partial<Record<GameEvent["kind"], Verdict>>> = {
	weak: "weak",
	resisted: "resists",
	immune: "immune",
};

/** The verdict an event tells with a word, or null for any other and for those already well known. */
export function saidBy({ isSaid, kind }: GameEvent): Verdict | null {
	return isSaid === true ? (TOLD[kind] ?? null) : null;
}

/** The words of one translator, written once and kept while the language is the same. */
const WRITTEN = new WeakMap<I18n["t"], VerdictNames>();

/** What each verdict is called. */
export function verdictNames(t: I18n["t"]): VerdictNames {
	let names = WRITTEN.get(t);
	if (names === undefined) {
		names = {
			weak: t("weaknesses.verdicts.weak"),
			resists: t("weaknesses.verdicts.resists"),
			immune: t("weaknesses.verdicts.immune"),
		};
		WRITTEN.set(t, names);
	}
	return names;
}
