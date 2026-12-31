/**
 * What moves in the mine: the cart in the two ways its rails can go, the dust before it, and the charge a
 * Muki throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { cartX } from "./effects/cart-x";
import { cartY } from "./effects/cart-y";
import { powder } from "./effects/powder";

/** The effects of the mine. */
export const MINE_EFFECTS: StyleEffects = {
	"mine/cart-x": cartX,
	"mine/cart-y": cartY,
	"mine/powder": powder,
};
