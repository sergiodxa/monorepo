/**
 * The colors of the potions: what each one is filled with, wherever it shows, and the glass and the cork around
 * it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PotionKind } from "~/app/services/game/types";

import type { Palette } from "../sprite";

import { EDGE } from "../icon-lines";

/** The light and the dark of what is in each potion, wherever it shows. */
export const POTION_COLORS: Readonly<Record<PotionKind, readonly [light: string, dark: string]>> = {
	potion: ["#f05848", "#a82c38"],
	mana: ["#58a0f8", "#2c58c0"],
	stamina: ["#f8c040", "#b87820"],
};

/** The glass and the cork of every bottle, around what it is filled with. */
export function bottle([a, A]: readonly [string, string], l: string): Palette {
	return { o: EDGE, k: "#d8a060", K: "#8c5830", g: "#b8e4dc", G: "#7cb0b0", w: "#ffffff", a, A, l };
}
