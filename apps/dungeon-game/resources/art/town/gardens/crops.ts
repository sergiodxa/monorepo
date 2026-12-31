/**
 * What is planted in the gardens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { CABBAGE } from "./plants/cabbage";
import { CARROT } from "./plants/carrot";
import { DAISY } from "./plants/daisy";
import { PUMPKIN } from "./plants/pumpkin";
import { TOMATO } from "./plants/tomato";
import { TULIP } from "./plants/tulip";

/** Each plant, small enough to walk among. */
const PLANTS: Readonly<Record<string, Bitmap>> = {
	cabbage: CABBAGE,
	carrot: CARROT,
	tomato: TOMATO,
	pumpkin: PUMPKIN,
	tulip: TULIP,
	daisy: DAISY,
};

/** The names of what is planted, in the order the rows of a garden take them. */
export const CROPS = ["cabbage", "carrot", "tulip", "tomato", "pumpkin", "daisy"] as const;

/** Two plants of a kind on their ridge, with their shadow. */
function drawCrop(plant: Bitmap): string[] {
	let sketch = new Sketch();
	for (let [x, y] of [
		[2, 3],
		[18, 5],
	] as const) {
		sketch
			.fill(x + 1, y + plant.height - 1, 11, 3, "_")
			.stamp(plant, x, y)
			.stamp(plant, x, y + 14);
	}
	return sketch.tile();
}

/** A row of each plant, by its name. */
export const CROP_ROWS: Family = familyOf(
	Object.fromEntries(CROPS.map((name) => [name, drawCrop(PLANTS[name]!)])),
	TOWN_PALETTE,
);
