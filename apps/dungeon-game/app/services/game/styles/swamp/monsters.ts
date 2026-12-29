/**
 * The monsters that came with the Swamp, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { SWAMP_SPECIES } from "./species";

import { FISHMAN } from "./fishman";
import { KAPPA } from "./kappa";
import { LIZARDMAN } from "./lizardman";
import { OCTOPUS } from "./octopus";

/** What each monster of the style is. */
export const SWAMP_MONSTERS = {
	lizardman: LIZARDMAN,
	fishman: FISHMAN,
	octopus: OCTOPUS,
	kappa: KAPPA,
} as const satisfies Record<(typeof SWAMP_SPECIES)[number], Monster>;
