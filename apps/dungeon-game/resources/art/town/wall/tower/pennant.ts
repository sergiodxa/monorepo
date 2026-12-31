/**
 * The pennant over a tower.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The pennant over a tower. */
export const PENNANT: Bitmap = drawn(
	[
		"0000.......",
		"0δγγ000000.",
		"0δγβββββγ0.",
		"0δγβββγγ0..",
		"0δγββββγγ0.",
		"0δγγ000000.",
		"0000.......",
	],
	TOWN_PALETTE,
);
