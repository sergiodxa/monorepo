/**
 * What the Temple of Serpents sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SERPENTS_SPECIES } from "~/app/services/game/styles/serpents/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const serpents = {} as const satisfies Recipes<(typeof SERPENTS_SPECIES)[number]>;
