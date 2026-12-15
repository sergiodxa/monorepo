/**
 * Schema for passkey sign-in: the assertion the browser produced, posted as one JSON string
 * field by the sign-in page's hidden form. The relying party validates its structure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** The passkey sign-in form: the assertion as JSON. */
export const PasskeySignInSchema = s.object({
	assertion: s.string().pipe(checks.minLength(1)),
});
