/**
 * What moves in the Rivers of Lava: a crack that swells, the jet that comes out of it, and what the back of a snake
 * does to the lava it swims under.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { jet } from "./effects/jet";
import { ripple } from "./effects/ripple";
import { swell } from "./effects/swell";

/** The effects of the style. */
export const RIVERS_EFFECTS: StyleEffects = {
	"rivers/swell": swell,
	"rivers/jet": jet,
	"rivers/ripple": ripple,
};
