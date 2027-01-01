/**
 * The Charge of Hercules, a heavy disc of bronze with the head of a lion for a boss: its
 * mane fills the shield to the rim, and a ring hangs from its mouth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#28101c",
	b: "#f0c080",
	a: "#a86838",
	A: "#6c3c24",
	m: "#c86020",
	M: "#803018",
	f: "#f8c868",
	F: "#d09040",
	k: "#38141c",
	r: "#e8e0d0",
};

/** The Charge of Hercules, a lion looking ahead. */
export const CHARGE_SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".obmmmmAo.",
		"obmMmmMmAo",
		"obmffffmAo",
		"obfkffkfAo",
		"obmffffmAo",
		"obMfkkFMAo",
		"oamrffrmAo",
		".oAmrrmAo.",
		"..oooooo..",
	],
	{ palettes: { default: COLORS } },
);

/** The Charge of Hercules, with the ring in the mouth of the lion. */
export const CHARGE_SHIELD_ICON = Bitmap.parse(
	[
		"....oooooooo....",
		"..oobbbbbbbaoo..",
		".obbammmmmmaaAo.",
		".obmmMmmmmMmmAo.",
		"obammffffffmmaAo",
		"obmmffffffffmmAo",
		"obmMfkkffkkfMmAo",
		"obmmffkffkffmmAo",
		"obmMfffffFffMmAo",
		"obmmffFkkFffmmAo",
		"obmMmfFkkFfmMmAo",
		"obammrffffrmmaAo",
		".obmmrmMMmrmmAo.",
		".oaAmmrrrrmmAAo.",
		"..ooAAAAAAAAoo..",
		"....oooooooo....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
