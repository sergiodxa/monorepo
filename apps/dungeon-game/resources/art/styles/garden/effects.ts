/**
 * What the Wild Garden and its monsters are drawn with: the briars asleep, budding and up, the stumps that hold
 * them, what hides each plant and the pollen of the pink slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { CACTUS_EFFECTS } from "./cactus-effects";
import { briarX } from "./effects/briar-x";
import { briarY } from "./effects/briar-y";
import { bud } from "./effects/bud";
import { pollen } from "./effects/pollen";
import { snapPlantHidden } from "./effects/snap-plant-hidden";
import { stump } from "./effects/stump";
import { thorns } from "./effects/thorns";
import { MANDRAKE_EFFECTS } from "./mandrake-effects";

/** The effects. */
export const GARDEN_EFFECTS: StyleEffects = {
	...CACTUS_EFFECTS,
	...MANDRAKE_EFFECTS,
	"garden/stump": stump,
	"garden/briar-x": briarX,
	"garden/briar-y": briarY,
	"garden/bud": bud,
	"garden/thorns": thorns,
	"garden/snap-plant-hidden": snapPlantHidden,
	"garden/pollen": pollen,
};
