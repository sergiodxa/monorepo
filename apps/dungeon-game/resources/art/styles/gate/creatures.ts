/**
 * How the monsters of the Gate of Demons look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GATE_SPECIES } from "~/app/services/game/styles/gate/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const GATE_CREATURES = {} as const satisfies Record<
	(typeof GATE_SPECIES)[number],
	StyleCreature
>;
