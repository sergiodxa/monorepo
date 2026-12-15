/**
 * Schema for answering the passkey offer: enrol the credential the browser created, or
 * skip. Either answer completes the held sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** The offer form: `intent=enrol` with the registration response as JSON, or `intent=skip`. */
export const PasskeyOfferSchema = s.variant("intent", {
	enrol: s.object({
		intent: s.literal<"enrol">("enrol"),
		credential: s.string().pipe(checks.minLength(1)),
	}),
	skip: s.object({ intent: s.literal<"skip">("skip") }),
});
