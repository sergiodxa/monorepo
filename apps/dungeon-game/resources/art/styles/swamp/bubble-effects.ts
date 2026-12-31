/**
 * The bubbles of gas of the Swamp: the hole they come out of, the bubble as it drifts and as it trembles, and the green
 * cloud it bursts into.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { bubble } from "./bubble-effects/bubble";
import { bubbleLate } from "./bubble-effects/bubble-late";
import { burst } from "./bubble-effects/burst";
import { vent } from "./bubble-effects/vent";

/** The effects of the bubbles. */
export const BUBBLE_EFFECTS: StyleEffects = {
	"swamp/vent": vent,
	"swamp/bubble": bubble,
	"swamp/bubble-late": bubbleLate,
	"swamp/burst": burst,
};
