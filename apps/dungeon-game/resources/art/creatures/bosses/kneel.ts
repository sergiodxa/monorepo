/**
 * How far a giant out of breath sinks on its knees. Shared by the drawings of the guards of the stairs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";

/** How far a giant out of breath sinks on its knees. */
export function kneel(moment: Moment): Moment {
	return moment.isTired ? { ...moment, sink: moment.sink + 4 } : moment;
}
