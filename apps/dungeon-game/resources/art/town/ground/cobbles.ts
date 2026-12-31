/**
 * The paving of the streets and the square.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { cobbleAt } from "./surfaces";
import { TOWN_VARIANTS } from "./variants";

/** The tiles of cobbles, by which of their stones are lighter. */
export const COBBLES: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: TOWN_VARIANTS.cobbles }, (_, index) => [
			index,
			new Sketch().each((x, y) => cobbleAt(x, y, index)),
		]),
	),
	TOWN_PALETTE,
);
