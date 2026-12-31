/**
 * What the detail of the Temple of Serpents and its monsters are drawn with, by name: heads of stone that look out of the
 * walls, with their eyes dark or lit, and the crust of whoever turns to stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { crust } from "./effects/crust";
import { head } from "./effects/head";

/** The effects. */
export const SERPENTS_EFFECTS: StyleEffects = {
	"serpents/head-right": head(1, false),
	"serpents/head-left": head(-1, false),
	"serpents/head-right-lit": head(1, true),
	"serpents/head-left-lit": head(-1, true),
	"serpents/crust": crust,
};
