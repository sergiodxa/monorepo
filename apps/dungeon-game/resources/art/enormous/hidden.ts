/**
 * The enormous things that are inside of something else: whoever sleeps under the ice and the tusk in it, and what the
 * walls of the Abyss are shaped like, drawn only with light and shadow so it is made of the very stone it is on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { eyelid } from "./hidden/eyelid";
import { print } from "./hidden/print";
import { sleeper } from "./hidden/sleeper";
import { tusk } from "./hidden/tusk";

/** What is hidden, ready to cut in tiles. */
export const HIDDEN = {
	sleeper,
	tusk,
	print,
	eyelid,
} as const;
