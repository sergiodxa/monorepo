/**
 * What every band of Malfoid's landing is given, so each draws the same page in the same
 * language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LandingCopy } from "~/resources/content/malfoid/landing";

/** Props every band receives: the page's words. */
export interface BandProps {
	t: LandingCopy;
}
