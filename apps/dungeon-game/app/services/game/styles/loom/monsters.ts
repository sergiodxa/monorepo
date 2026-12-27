/**
 * The monsters of The Loom, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LOOM_SPECIES } from "./species";

import { MANTIS } from "./mantis";
import { SPIDERLING } from "./spiderling";
import { WEAVER } from "./weaver";

/** What each monster of the style is. */
export const LOOM_MONSTERS = {
	spiderling: SPIDERLING,
	mantis: MANTIS,
	weaver: WEAVER,
} as const satisfies Record<(typeof LOOM_SPECIES)[number], Monster>;
