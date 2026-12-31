/**
 * Wood as it shows on the furniture of the town's buildings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../../sketch";

/** Wood as it shows on a piece of furniture, with boards along or across it. */
export function woodAt(x: number, y: number, salt: number, isDark = false): string {
	let isGrain = grain(x >> 3, y, salt) < 0.16;
	if (isDark) return isGrain ? "H" : "G";
	return isGrain ? "G" : "F";
}
