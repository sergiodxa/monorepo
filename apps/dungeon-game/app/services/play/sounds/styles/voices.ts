/**
 * What every style has to sound like, so no monster of one attacks in silence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recipe } from "../recipe";

/** A sound for the warning of each monster and one for its attack, besides any other its style needs. */
export type Recipes<Species extends string> = Readonly<
	Record<`${Species}-signal` | `${Species}-attack`, (variant: number) => Recipe>
> &
	Readonly<Record<string, (variant: number) => Recipe>>;
