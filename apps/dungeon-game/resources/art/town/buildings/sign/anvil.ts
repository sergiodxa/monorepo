/**
 * The anvil on the sign of the smithy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The anvil on the sign of the smithy. */
export const ANVIL: Bitmap = drawn(
	[
		"............",
		"00000000000.",
		"0666666666o0",
		".0777777770.",
		"..00077000..",
		"....0770....",
		"....0770....",
		"..00777700..",
		"..07777770..",
		"..00000000..",
	],
	TOWN_PALETTE,
);
