/**
 * What the safe places of the dungeon, the yards of the homes, and the bank add to the
 * tiles of the town: signs, a stall for trips, a tent with its beds and a dummy to practice on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, join, named } from "../tileset";

import { BEDROLLS } from "./services/bedroll";
import { DUMMIES } from "./services/dummy";
import { RACK } from "./services/rack";
import { SERVICE_SIGNS } from "./services/sign";
import { TENT } from "./services/tent";
import { TRAVEL_STALL } from "./services/travel-stall";

/** The new tiles, all in the colors of the town. */
export const SERVICE_TILES: Tiles = join(
	named("sign", SERVICE_SIGNS),
	cut("stall-travel", TRAVEL_STALL),
	cut("tent", TENT),
	cutFrames("bedroll", BEDROLLS),
	cutFrames("dummy", DUMMIES),
	cut("rack", RACK),
);

export { DUMMY_FRAMES, dummyFrame } from "./services/dummy";
export type { ServiceSign } from "./services/sign";
