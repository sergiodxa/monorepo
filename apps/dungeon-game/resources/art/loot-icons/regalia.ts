/**
 * The icon of the breastplate of orichalcum, bare and in every dye.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Dye } from "~/app/services/game/look";

import { DYES } from "~/app/services/game/look";

import { DYE_TONES, MATERIALS } from "../hero";
import { EDGE, outline } from "../icon-lines";

/** The metal from its lightest color to its darkest. */
const [N, M, S, Q] = MATERIALS.orichalcum;

/** Its stripe is `p`: bare metal, or the color of a dye. */
const PALETTES = {
	default: { o: EDGE, n: N, m: M, M: S, q: Q, r: "#58f0e0", p: M },
	...(Object.fromEntries(DYES.map((dye) => [dye, { p: DYE_TONES[dye].tones[1] }])) as Record<
		Dye,
		{ p: string }
	>),
};

/** The breastplate of orichalcum: winged shoulders, a gem and the stripe that takes the paint. */
export const REGALIA = Bitmap.parse(
	outline([
		"................",
		".n............M.",
		".nn..n....M..MM.",
		".nmm.nn..mM.mMM.",
		".nmmmnmmmmMmmMM.",
		"..mmnnmppmmMMM..",
		"..qMnnmppmmMMq..",
		"....nmrrrrmM....",
		"....nmrrrrmM....",
		"....nmmrrmmM....",
		".....nmppmM.....",
		".....nmppmM.....",
		"....qqqqqqqq....",
		"....nmmqqmmM....",
		"....nmM..mmM....",
		"................",
	]),
	{ palettes: PALETTES },
);
