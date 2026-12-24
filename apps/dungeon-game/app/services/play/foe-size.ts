/**
 * How much larger than its kind a foe is drawn, so its size tells how dangerous it is before the fight.
 * Its body, its flames, its signs and its bubble all read it from here and stay together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";

/** The size of a strong foe and of the giant Thor sends for, as times that of a common one. */
const SIZES = { strong: 1.25, giant: 1.75 } as const;

/** How many times larger than its kind a foe is. */
export function grownBy({ isGiant, strong }: Pick<Foe, "isGiant" | "strong">): number {
	if (isGiant === true) return SIZES.giant;
	return strong ? SIZES.strong : 1;
}
