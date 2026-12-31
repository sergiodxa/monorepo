/**
 * What moves in the marsh: its puffballs as they wait, as they swell and once they are empty, and the ladle of brew
 * the Marsh Witch throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { brew } from "./effects/brew";
import { puff } from "./effects/puff";
import { puffHusk } from "./effects/puff-husk";
import { puffSwell } from "./effects/puff-swell";

/** The effects of the marsh. */
export const MARSH_EFFECTS: StyleEffects = {
	"marsh/puff": puff,
	"marsh/puff-swell": puffSwell,
	"marsh/puff-husk": puffHusk,
	"marsh/brew": brew,
};
