/**
 * The slime of the crypt, which hardly shows. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { dyed } from "./dyed";

/** The slime of the crypt, which hardly shows. */
export const clearSlime: Variant = {
	palettes: dyed({ a: "#f4fcff", b: "#4c6484", c: "#a8d0ec" }, { b: "#6c5088" }),
	isEmpty: true,
};
