/**
 * What every band of Malfoid Puzzle's landing is given, so each draws the same page in the same
 * language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PuzzleCopy } from "~/resources/content/malfoid/puzzle";

/** Props every band receives: the page's words. */
export interface BandProps {
	t: PuzzleCopy;
}
