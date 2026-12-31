/**
 * A baker's tall cap. It goes over the clothes of anybody in the town, placed from the upper left corner of their
 * figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { allAround, drawn } from "../costume";

/** A baker's tall cap. */
export const CAP = allAround({
	row: -4,
	bobs: true,
	bitmap: drawn([
		"....oooooooo....",
		"..oocccccccCoo..",
		".occcccccccccCo.",
		".occcccccccccCo.",
		".oCccCcccCccCCo.",
		"..oCcCcccCcCCo..",
		"..ooCCCCCCCCoo..",
		"..occcccccccCo..",
		"..occcccccccCo..",
		"..oooooooooooo..",
	]),
});
