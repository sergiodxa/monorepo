/**
 * Validates the kudos form. It names what the reader wants rather than asking for a toggle, so
 * sending it twice, or from a page rendered before the reader's kudos loaded, stays correct.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { enum_, object } from "remix/data-schema";

/** A tap on the button: `give` the kudos, or `remove` the ones given. */
export const KudosSchema = object({ kudos: enum_(["give", "remove"]) });
