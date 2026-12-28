/**
 * What the Gate of Demons sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GATE_SPECIES } from "~/app/services/game/styles/gate/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const gate = {} as const satisfies Recipes<(typeof GATE_SPECIES)[number]>;
