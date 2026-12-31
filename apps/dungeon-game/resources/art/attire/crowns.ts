/**
 * The crowns of the kings and queens as the character wears them. Each is the one its king falls with, made to fit: a
 * band that sits on the hair, with points that let it show between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { rowsOf } from "../bitmap";

import type { CrownShape } from "./crown";

import { GOBLIN_KING } from "./crowns/goblin-king";
import { HARPY_QUEEN } from "./crowns/harpy-queen";
import { IMP_KING } from "./crowns/imp-king";
import { LAMIA_QUEEN } from "./crowns/lamia-queen";
import { LICH } from "./crowns/lich";
import { LIZARDMAN_KING } from "./crowns/lizardman-king";
import { ONI_KING } from "./crowns/oni-king";
import { ORC_KING } from "./crowns/orc-king";
import { RAT_KING } from "./crowns/rat-king";
import { SLIME_KING } from "./crowns/slime-king";
import { TOAD_KING } from "./crowns/toad-king";
import { TRITON_KING } from "./crowns/triton-king";
import { WASP_QUEEN } from "./crowns/wasp-queen";
import { WIGHT_KING } from "./crowns/wight-king";

export type { CrownShape } from "./crown";

/** The rows of a drawing by its own letters, for the icon of the same piece on the floor. */
export function wholeOf(drawing: Bitmap<any, any>): Grid {
	let letters = Object.keys(drawing.colors).map((letter) => [letter, letter] as const);
	return rowsOf(drawing, Object.fromEntries(letters));
}

/** The crown of each king and queen. */
export const CROWNS = {
	"goblin-king": GOBLIN_KING,
	lich: LICH,
	"rat-king": RAT_KING,
	"slime-king": SLIME_KING,
	"wasp-queen": WASP_QUEEN,
	"toad-king": TOAD_KING,
	"harpy-queen": HARPY_QUEEN,
	"triton-king": TRITON_KING,
	"lizardman-king": LIZARDMAN_KING,
	"lamia-queen": LAMIA_QUEEN,
	"orc-king": ORC_KING,
	"imp-king": IMP_KING,
	"wight-king": WIGHT_KING,
	"oni-king": ONI_KING,
} as const satisfies Readonly<Record<string, CrownShape>>;
