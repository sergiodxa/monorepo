/**
 * How the monsters of the Swamp look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SWAMP_SPECIES } from "~/app/services/game/styles/swamp/species";

import type { StyleCreature } from "../look";

import { FISHMAN } from "./fishman";
import { KAPPA } from "./kappa";
import { LIZARDMAN } from "./lizardman";
import { OCTOPUS } from "./octopus";

/** The monsters by species. */
export const SWAMP_CREATURES = {
	lizardman: LIZARDMAN,
	fishman: FISHMAN,
	octopus: { ...OCTOPUS, thrown: { "octopus-ink": "swamp/ink-ball" } },
	kappa: KAPPA,
} as const satisfies Record<(typeof SWAMP_SPECIES)[number], StyleCreature>;
