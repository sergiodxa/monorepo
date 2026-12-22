/**
 * Validates the kudos form. It names the total the reader wants rather than an amount to add, so
 * sending it twice, or from a page rendered before the reader's kudos loaded, stays correct.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { enum_, object, optional, string } from "remix/data-schema";

import { READER_KUDOS_MAX } from "~/config/kudos";

/** The kudos a held button reached, a whole number up to {@link READER_KUDOS_MAX}. */
const TOTAL = string()
	.refine((value) => /^[1-9]\d?$/.test(value), "Unknown amount")
	.transform(Number)
	.refine((value) => value <= READER_KUDOS_MAX, "Too many kudos");

/**
 * A tap on the button: `give` kudos, or `remove` all the reader gave. A hold sends the `total`
 * it reached; without one, as from a plain form post, a reader gives a single kudos.
 */
export const KudosSchema = object({ kudos: enum_(["give", "remove"]), total: optional(TOTAL) });
