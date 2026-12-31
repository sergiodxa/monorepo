/**
 * What the monsters of the Swamp do that their bodies do not show: a tail that sweeps, a shell that rolls, the ink of the
 * octopus, and the eyes of a slime in the mud.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { ink } from "./monster-effects/ink";
import { inkBall } from "./monster-effects/ink-ball";
import { kappaShell } from "./monster-effects/kappa-shell";
import { oliveSlimeHidden } from "./monster-effects/olive-slime-hidden";
import { tail } from "./monster-effects/tail";

/** The effects of the monsters. */
export const SWAMP_MONSTER_EFFECTS: StyleEffects = {
	"swamp/tail": tail,
	"swamp/kappa-shell": kappaShell,
	"swamp/ink-ball": inkBall,
	"left/ink": ink,
	"swamp/olive-slime-hidden": oliveSlimeHidden,
};
