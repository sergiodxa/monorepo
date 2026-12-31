/**
 * Every look of its own a worn piece has, by the id of the piece, so whoever draws the character finds it by what
 * the slot holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { BodyAttire, FeetAttire, HandsAttire, HeadAttire } from "./attire";

import { coatOf } from "./coats";
import { crownOf } from "./crown";
import { CROWNS } from "./crowns";
import { DRAGON_BOOTS, DRAGON_COATS, DRAGON_HELMS } from "./dragons";
import { GOD_COATS, GOD_SHOES } from "./god-coats";
import { GOD_HEADS } from "./god-heads";
import { HERO_BODIES, HERO_FEET, HERO_HANDS, HERO_HEADS } from "./heroes";
import { FANG_HANDS, QUEEN_BOOTS, QUEEN_COAT, QUEEN_CROWN } from "./queen";

/** The dragons whose helm belongs to a set, but the one whose helm had a name before its set. */
type NewHelm = Exclude<keyof typeof DRAGON_HELMS, "fafnir">;

/** A piece with a look of its own on the head. */
export type HeadLook =
	| keyof typeof HERO_HEADS
	| `${keyof typeof CROWNS | NewHelm | GodId}-head`
	| "fafnir"
	| "tiamat-head";

/** A piece with a look of its own on the body. */
export type BodyLook =
	| keyof typeof HERO_BODIES
	| `${keyof typeof DRAGON_COATS | GodId}-body`
	| "tiamat-body";

/** A piece with a look of its own on the feet. */
export type FeetLook =
	| keyof typeof HERO_FEET
	| `${keyof typeof DRAGON_BOOTS | GodId}-feet`
	| "tiamat-feet";

/** A pair of cestuses with colors of its own. */
export type HandsLook = keyof typeof HERO_HANDS | "tiamat-hand";

/** What each piece looks like on the head. */
export const HEADS = {
	...HERO_HEADS,
	"tiamat-head": crownOf(QUEEN_CROWN),
	...Object.fromEntries(
		Object.entries({ ...CROWNS, ...GOD_HEADS }).map(
			([who, shape]) => [`${who}-head`, crownOf(shape)] as const,
		),
	),
	...Object.fromEntries(
		Object.entries(DRAGON_HELMS).map(
			([dragon, shape]) =>
				[dragon === "fafnir" ? dragon : `${dragon}-head`, crownOf(shape)] as const,
		),
	),
} as Readonly<Record<HeadLook, HeadAttire>>;

/** What each piece looks like on the body. */
export const BODIES = {
	...HERO_BODIES,
	"tiamat-body": coatOf(QUEEN_COAT),
	...Object.fromEntries(
		Object.entries({ ...DRAGON_COATS, ...GOD_COATS }).map(
			([who, shape]) => [`${who}-body`, coatOf(shape)] as const,
		),
	),
} as Readonly<Record<BodyLook, BodyAttire>>;

/** What each piece looks like on the feet. */
export const FEET = {
	...HERO_FEET,
	"tiamat-feet": QUEEN_BOOTS,
	...Object.fromEntries(
		Object.entries({ ...DRAGON_BOOTS, ...GOD_SHOES }).map(
			([who, boots]) => [`${who}-feet`, boots] as const,
		),
	),
} as Readonly<Record<FeetLook, FeetAttire>>;

/** What each pair of cestuses looks like. */
export const HANDS: Readonly<Record<HandsLook, HandsAttire>> = {
	...HERO_HANDS,
	"tiamat-hand": FANG_HANDS,
};
