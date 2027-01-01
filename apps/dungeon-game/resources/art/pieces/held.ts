/**
 * The pieces with a name that are seen in a hand, each with a shape and colors of its own whatever it is made of.
 * They are drawn point up, and a hand takes each where it would take any other of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

import type { Pull } from "../weapons/pulls";

import { shieldDrawings } from "../gear/shields/named";

import { ARTHUR } from "./held/arthur";
import { AYAR } from "./held/ayar";
import { CRYSTAL_SKULL } from "./held/crystal";
import { DAGDA } from "./held/dagda";
import { DISCOBOLUS } from "./held/discobolus";
import { DISCOBOLUS_RIM } from "./held/discobolus-rim";
import { IRON_MASK } from "./held/ironmask";
import { JOYEUSE } from "./held/joyeuse";
import { MEDEA } from "./held/medea";
import { MERLIN } from "./held/merlin";
import { MIDAS } from "./held/midas";
import { MORGANA } from "./held/morgana";
import { NIGHTS } from "./held/nights";
import { NUADA } from "./held/nuada";
import { OBERON } from "./held/oberon";
import { QUIXOTE } from "./held/quixote";
import { ROBIN } from "./held/robin";
import { ROSETTA } from "./held/rosetta";
import { SPARTACUS } from "./held/spartacus";
import { TRITON } from "./held/triton";

/** The pieces a hand holds, by their id. */
export const HELD_PIECES = {
	medea: MEDEA,
	spartacus: SPARTACUS,
	nuada: NUADA,
	joyeuse: JOYEUSE,
	dagda: DAGDA,
	quixote: QUIXOTE,
	triton: TRITON,
	ayar: AYAR,
	discobolus: DISCOBOLUS,
	merlin: MERLIN,
	midas: MIDAS,
	arthur: ARTHUR,
	nights: NIGHTS,
	morgana: MORGANA,
	crystal: CRYSTAL_SKULL,
	oberon: OBERON,
	rosetta: ROSETTA,
	ironmask: IRON_MASK,
	...shieldDrawings("held"),
} as const satisfies Readonly<Record<string, Bitmap<any, any>>>;

/** What is thin enough to look like something else by its rim, which is how it is seen from the side at rest. */
export const RIMS = {
	discobolus: DISCOBOLUS_RIM,
} as const satisfies Readonly<Partial<Record<keyof typeof HELD_PIECES, Bitmap<any, any>>>>;

/** The bow with a drawing of its own, with a frame for each moment of drawing it. */
export const BOW_PIECES = {
	robin: ROBIN,
} as const satisfies Readonly<Record<string, Sprite<Pull, any, any, any>>>;

/**
 * How far to the right and down the hand takes a piece from where it would take any other of its kind, in pixels of
 * its drawing. The rest are held where the others are.
 */
export const GRIP_SHIFTS: Readonly<
	Partial<Record<keyof typeof HELD_PIECES, readonly [right: number, down: number]>>
> = {
	medea: [1, 2.5],
	spartacus: [1, 1.5],
	nuada: [1, 3],
	quixote: [2, 5],
	dagda: [0.5, 1],
	merlin: [1, 0.5],
	midas: [1, 3],
	morgana: [1, 1],
	crystal: [1, 0],
};
