/**
 * The enormous things somebody made: the hand and the foot of a fallen statue in the ruins, and the gear and the chain
 * of the forge. The hand and the foot are marble with cracks, and the metal has rust.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { chain } from "./made/chain";
import { foot } from "./made/foot";
import { gear } from "./made/gear";
import { hand } from "./made/hand";

/** What was made, ready to cut in tiles. */
export const MADE = {
	hand,
	foot,
	gear,
	chain,
} as const;
