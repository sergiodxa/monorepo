/**
 * How the pieces of legend that are worn look on the character: the mail of Beowulf, the boots of the cat and the
 * hands of Enkidu, beside the headdress of Moctezuma.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BodyAttire, FeetAttire, HandsAttire, HeadAttire } from "./attire";

import { BEOWULF } from "./heroes/beowulf";
import { MOCTEZUMA } from "./heroes/moctezuma";

/** The looks of the head, by the id of the piece. */
export const HERO_HEADS = { moctezuma: MOCTEZUMA } as const satisfies Record<string, HeadAttire>;

/** The looks of the body, by the id of the piece. */
export const HERO_BODIES = { beowulf: BEOWULF } as const satisfies Record<string, BodyAttire>;

/** The looks of the feet, by the id of the piece. */
export const HERO_FEET = {
	puss: { tones: ["#f07858", "#d03c38", "#842030"], edge: "#fff0d8" },
} as const satisfies Record<string, FeetAttire>;

/** The looks of the hands, by the id of the pair they wear. */
export const HERO_HANDS = {
	enkidu: { tones: ["#c87848", "#8c4424", "#54281c"], cuff: "#50d070", claws: "#fff8e8" },
} as const satisfies Record<string, HandsAttire>;
