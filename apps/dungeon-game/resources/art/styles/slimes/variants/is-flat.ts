/**
 * Whether a slime is too flat for anything to show inside of it. Shared by the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../../creatures/creature";

/** Whether a slime is too flat for anything to show inside of it. */
export function isFlat({ frame, pose, thrust }: Moment): boolean {
	return (pose === "fall" && frame === 1) || thrust < -0.8;
}
