/**
 * The torches of the wall, and the flame they have at night.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A torch in its iron ring, and apart from it the flame it has at night. */
export function drawTorch(): string[] {
	return new Sketch()
		.fill(14, 14, 5, 15, "0")
		.fill(15, 15, 3, 13, "F")
		.fill(15, 15, 1, 13, "E")
		.fill(12, 18, 9, 4, "0")
		.fill(13, 19, 7, 2, "7")
		.tile();
}

/** The flame of a torch. */
export function drawFlame(): string[] {
	let flame = [
		"....0....",
		"...0y0...",
		"..0yx0...",
		"..0xux0..",
		".0yxuxy0.",
		".0xuuux0.",
		".0xuAux0.",
		"..0xuu0..",
		"...000...",
	];
	return new Sketch().stamp(flame, 12, 5).tile();
}

/** The torch in its ring, out. */
export const TORCH: Bitmap = drawn(drawTorch(), TOWN_PALETTE);

/** The flame, drawn over the torch while it burns. */
export const TORCH_FLAME: Bitmap = drawn(drawFlame(), TOWN_PALETTE);
