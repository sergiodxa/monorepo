/**
 * The enormous things that grew: the ribs and the shell of the caves, now stone, and the root and the braid of the
 * forest. All but the shell go on for as long as the wall they are on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { braid } from "./growing/braid";
import { ribs } from "./growing/ribs";
import { root } from "./growing/root";
import { shell } from "./growing/shell";

/** What grew, ready to cut in tiles. */
export const GROWN = {
	ribs,
	shell,
	root,
	braid,
} as const;
