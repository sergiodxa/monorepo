/**
 * How the monsters of the Loom look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LOOM_SPECIES } from "~/app/services/game/styles/loom/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const LOOM_CREATURES = {} as const satisfies Record<
	(typeof LOOM_SPECIES)[number],
	StyleCreature
>;
