/**
 * How a hit that does better or worse than usual is told: the word over the foe in the player's
 * language, the color each verdict has wherever it appears, and what the journal says of a species.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { DamageType } from "~/app/services/game/damage";
import type { GameEvent } from "~/app/services/game/types";
import type { Lore, Verdict } from "~/app/services/game/weaknesses";

import { hasBar } from "~/app/services/game/foes/bosses";

import { bossNames } from "./boss-bar";
import { wordsOf } from "./economy/news";

/** The word of each verdict. */
export type VerdictNames = Readonly<Record<Verdict, string>>;

/** Every verdict, in the order the journal tells them. */
const VERDICTS = ["weak", "resists", "immune"] as const satisfies ReadonlyArray<Verdict>;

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

/** The names of some types of damage, joined as the end of a sentence. */
export function typesText(t: I18n["t"], types: ReadonlyArray<DamageType>): string {
	let names = types.map((type) => t(`weaknesses.types.${type}`));
	let last = names.pop() ?? "";
	if (names.length === 0) return last;
	return t("weaknesses.journal.and", { first: names.join(", "), last });
}

/** What the journal keeps of a species. */
export interface LorePage {
	name: string;
	/** What it is weak to, to be read without opening the page; a mark while nobody knows. */
	weakness: string;
	about: string;
}

/** The journal's page about a species, which only tells what the player has seen. A boss has its title first. */
export function lorePage(t: I18n["t"], lore: Lore): LorePage {
	let name = wordsOf(t, lore.species).one;
	let known = VERDICTS.filter((verdict) => lore[verdict].length > 0).map((verdict) =>
		t(`weaknesses.journal.about.${verdict}`, { types: typesText(t, lore[verdict]) }),
	);
	if (lore.weak.length === 0) known.push(t("weaknesses.journal.unknown"));
	if (hasBar(lore.species)) known.unshift(`${bossNames(t)[lore.species].title}.`);
	return {
		name: name.charAt(0).toUpperCase() + name.slice(1),
		weakness: lore.weak.length === 0 ? "?" : typesText(t, lore.weak),
		about: known.join(" "),
	};
}
