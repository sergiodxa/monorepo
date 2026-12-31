/**
 * The fruit somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The fruit somebody brought to the feast. */
export const FRUIT: Bitmap = drawn(
	[
		"......00..........",
		".....0J00.00......",
		"...0033300J00.....",
		"..0322330333300...",
		".03233330323330...",
		".033333332333340..",
		"0RRRRRRRRRRRRRRV0.",
		".0000000000000000.",
	],
	TOWN_PALETTE,
);
