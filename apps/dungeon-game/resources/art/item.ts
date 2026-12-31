/**
 * The drawings of what foes carry, what is dropped or used, crystals by size, what stands on a floor,
 * and the furniture of the character's room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Plate } from "./bitmap";
import type { Grid, Palette } from "./sprite";

import { ARROW as ARROW_BITMAP } from "./item/arrow";
import { BAG as BAG_BITMAP } from "./item/bag";
import { BED as BED_BITMAP } from "./item/bed";
import { BONE_SHIELD as SHIELD } from "./item/bone-shield";
import { BONE_SHIELD_SIDE as SHIELD_SIDE } from "./item/bone-shield-side";
import { BOW as BOW_BITMAP } from "./item/bow";
import { CAMPFIRE } from "./item/campfire";
import { CRYSTAL } from "./item/crystal";
import { EMBERS as EMBERS_BITMAP } from "./item/embers";
import { LARGE_CRYSTAL } from "./item/large-crystal";
import { NOTICE as NOTICE_BITMAP } from "./item/notice";
import { NOTICE_TAIL as NOTICE_TAIL_BITMAP } from "./item/notice-tail";
import { RUSTY_BLADE as RUSTY_BLADE_BITMAP } from "./item/rusty-blade";
import { SHARD } from "./item/shard";
import { SMALL_CRYSTAL } from "./item/small-crystal";

/** A drawing with its own colors. */
export interface Drawing {
	grid: Grid;
	palette: Palette;
	/** Set when the grid already has two pixels for each unit; any other is enlarged to match. */
	detail?: 2;
}

/** The rusty blade a skeleton charges with, point to the right. */
export const RUSTY_BLADE: Plate = { bitmap: RUSTY_BLADE_BITMAP };

/** The archer's bow, aiming to the right. */
export const BOW: Plate = { bitmap: BOW_BITMAP };

/** An arrow flying to the right. */
export const ARROW: Plate = { bitmap: ARROW_BITMAP };

/** The crystals, from the smallest to the largest. */
export const CRYSTALS: ReadonlyArray<Plate> = [SHARD, SMALL_CRYSTAL, CRYSTAL, LARGE_CRYSTAL].map(
	(bitmap) => ({ bitmap }),
);

/** The bag left behind after a fall. */
export const BAG: Plate = { bitmap: BAG_BITMAP };

/** The bed, made and seen from its foot. */
export const BED: Plate = { detail: 2, bitmap: BED_BITMAP };

/** A guard's battered round shield with a skull on it, from the front. */
export const BONE_SHIELD: Plate = { bitmap: SHIELD.frame("whole") };

/** A guard's shield held out toward the right, and turned enough to show its skull. */
export const BONE_SHIELD_SIDE: Plate = { bitmap: SHIELD_SIDE.frame("whole") };

/** A guard's shield after a hit or two, with its first cracks. */
export const BONE_SHIELD_CRACKED: Plate = { bitmap: SHIELD.frame("cracked") };

/** A guard's shield about to break: split across, with pieces of its rim gone. */
export const BONE_SHIELD_SPLIT: Plate = { bitmap: SHIELD.frame("split") };

/** A guard's cracked shield from the side. */
export const BONE_SHIELD_SIDE_CRACKED: Plate = { bitmap: SHIELD_SIDE.frame("cracked") };

/** A guard's shield from the side, about to break. */
export const BONE_SHIELD_SIDE_SPLIT: Plate = { bitmap: SHIELD_SIDE.frame("split") };

/** A camp's fire, the first frame of its flames. */
export const CAMPFIRE_1: Plate = { detail: 2, bitmap: CAMPFIRE.frame("up") };

/** A camp's fire, its flames leaning right. */
export const CAMPFIRE_2: Plate = { detail: 2, bitmap: CAMPFIRE.frame("right") };

/** A camp's fire, its flames opening. */
export const CAMPFIRE_3: Plate = { detail: 2, bitmap: CAMPFIRE.frame("open") };

/** The same fire burnt out, on the same stones. */
export const EMBERS: Plate = { detail: 2, bitmap: EMBERS_BITMAP };

export { PASSAGE } from "./passage";

/** The bubble over a foe that has just noticed the character. */
export const NOTICE: Plate = { bitmap: NOTICE_BITMAP };

/** The tail of that bubble, whose first row opens its lower edge. */
export const NOTICE_TAIL: Plate = { bitmap: NOTICE_TAIL_BITMAP };
