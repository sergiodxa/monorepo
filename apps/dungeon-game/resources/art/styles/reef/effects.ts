/**
 * What moves in the nest: the spines a Pufferfish lets go of, the trident of the Triton on its way, and the fumes
 * over the poisoned pools.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { fumes } from "./effects/fumes";
import { spine } from "./effects/spine";
import { trident } from "./effects/trident";

/** The effects of the nest. */
export const REEF_EFFECTS: StyleEffects = {
	"reef/spine": spine,
	"reef/trident": trident,
	"reef/fumes": fumes,
};
