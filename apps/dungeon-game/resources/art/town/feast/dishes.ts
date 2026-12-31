/**
 * What the people of the town bring to a feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { CAKE } from "./dishes/cake";
import { DUMPLINGS } from "./dishes/dumplings";
import { FISH } from "./dishes/fish";
import { FRUIT } from "./dishes/fruit";
import { SALAD } from "./dishes/salad";
import { STEW } from "./dishes/stew";

/** What people bring, each on a plate as wide as a tile. */
const DISHES: ReadonlyArray<Bitmap> = [SALAD, FRUIT, CAKE, STEW, FISH, DUMPLINGS];

/** The dishes, each one on a tile of the table. */
export const FEAST_DISHES: Family = familyOf(
	Object.fromEntries(DISHES.map((grid, index) => [index, new Sketch().stamp(grid, 7, 18)])),
	TOWN_PALETTE,
);
