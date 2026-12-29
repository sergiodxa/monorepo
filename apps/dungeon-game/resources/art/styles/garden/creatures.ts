/**
 * How the monsters of the Wild Garden look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GARDEN_SPECIES } from "~/app/services/game/styles/garden/species";

import type { StyleCreature } from "../look";

import { BOAR } from "./boar";
import { CACTUS } from "./cactus";
import { MANDRAKE } from "./mandrake";
import { SNAP_PLANT } from "./snap-plant";

/** The monsters by species. */
export const GARDEN_CREATURES = {
	"snap-plant": { ...SNAP_PLANT, hint: "garden/snap-plant-hidden" },
	mandrake: MANDRAKE,
	cactus: CACTUS,
	boar: BOAR,
} as const satisfies Record<(typeof GARDEN_SPECIES)[number], StyleCreature>;
