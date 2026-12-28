/**
 * What the Cursed Castle sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CASTLE_SPECIES } from "~/app/services/game/styles/castle/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const castle = {} as const satisfies Recipes<(typeof CASTLE_SPECIES)[number]>;
