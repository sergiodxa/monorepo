/**
 * How the monsters of the Temple of Serpents look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SERPENTS_SPECIES } from "~/app/services/game/styles/serpents/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const SERPENTS_CREATURES = {} as const satisfies Record<
	(typeof SERPENTS_SPECIES)[number],
	StyleCreature
>;
