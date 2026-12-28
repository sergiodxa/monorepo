/**
 * The ways to fight a playthrough can begin with, one for each god, in the order the player goes through
 * them: from the easiest to understand to the strangest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "./types";

/** Where a style fights from: beside the foe, away from it, both, or behind an ally. */
export type FightingRange = "close" | "far" | "both" | "allies";

/** Where the style of each god fights from. The order they are written in is the one they are offered in. */
export const FIGHTING_STYLES: Readonly<Record<GodId, FightingRange>> = {
	tyr: "close",
	athena: "both",
	ogun: "close",
	thor: "both",
	pollux: "both",
	hermes: "close",
	neith: "far",
	kagutsuchi: "both",
	amaterasu: "both",
	illapa: "both",
	skadi: "far",
	shu: "close",
	morrigan: "both",
	pachamama: "both",
	hephaestus: "close",
	hecate: "far",
	hades: "allies",
	cernunnos: "allies",
	odin: "close",
	loki: "close",
};

/** The gods in the order their styles are offered in. */
export const STYLE_ORDER = Object.keys(FIGHTING_STYLES) as ReadonlyArray<GodId>;

/** The god some places away in that order, which goes around its ends. */
export function styleBeside(god: GodId, by: number): GodId {
	let count = STYLE_ORDER.length;
	return STYLE_ORDER[(STYLE_ORDER.indexOf(god) + by + count) % count]!;
}
