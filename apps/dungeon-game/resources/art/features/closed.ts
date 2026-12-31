/**
 * Closed eyes in a content arch, from the front and from the side. They go behind the hair that falls on the face,
 * with any hairstyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** Closed eyes. */
export const CLOSED = sidesOf({
	down: [10, ["...sos....sos...", "...oso....oso..."]],
	side: [10, ["...........sos..", "..........osos.."]],
});
