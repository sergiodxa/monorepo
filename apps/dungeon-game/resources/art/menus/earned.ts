/**
 * The star beside a skill earned from a god, in the light of the god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { GodId } from "~/app/services/game/types";

import { LIGHTS, PLAIN_LIGHT } from "../ascension";

/** The two tones of a light the star takes. */
function toned([b, m]: readonly [string, string, string]) {
	return { b, m };
}

/** A star of five points, for a character without a god. */
export const EARNED = Bitmap.parse(
	[
		"....k....",
		"...kbk...",
		"...kbk...",
		"kkkbbbkkk",
		"kbbbbbmmk",
		".kkbbmkk.",
		"..kbmmk..",
		".kbmkmmk.",
		".kkk.kkk.",
	],
	{ palettes: { default: { k: "#0a0818", ...toned(PLAIN_LIGHT) } } },
);

/** The same star in the light of each god. */
export const EARNED_FROM = Object.fromEntries(
	Object.entries(LIGHTS).map(([god, light]) => [god, EARNED.recolor(toned(light))]),
) as Readonly<Record<GodId, typeof EARNED>>;
