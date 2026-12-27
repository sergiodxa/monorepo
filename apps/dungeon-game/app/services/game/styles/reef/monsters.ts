/**
 * The monsters of the Hydra's Nest, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { REEF_SPECIES } from "./species";

/** What each monster of the style is. */
export const REEF_MONSTERS = {} as const satisfies Record<(typeof REEF_SPECIES)[number], Monster>;
