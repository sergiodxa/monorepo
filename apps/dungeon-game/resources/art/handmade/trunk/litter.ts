/**
 * What the tree left on the floor as it fell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture, rod } from "../sculpture";

import { MATERIALS } from "./parts";

/** Draws the leaves and the splinters between the stump and the trunk. */
export function drawLitter(): Bitmap {
	let drawing = new Sculpture(9, 5, MATERIALS);
	for (let index = 0; index < 34; index++) {
		let [x, y] = [grain(index, 1, 18) * 280 + 4, grain(index, 2, 18) * 150 + 4];
		let [wide, high] = [(grain(index, 3, 18) - 0.5) * 18, (grain(index, 4, 18) - 0.5) * 8];
		let isLeaf = index % 3 > 0;
		drawing.add(
			isLeaf ? "shelf" : "heart",
			rod({ x, y }, { x: x + wide, y: y + high }, isLeaf ? 2.4 : 1.8, 0.8),
			!isLeaf,
		);
	}
	return drawing.bitmap();
}
