/**
 * Schema for the onboarding form. Every field is optional: one left blank reads as empty
 * and keeps the value the account was created with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** Most characters a name or username may have, so neither breaks the pages that show it. */
const NAME_MAX_LENGTH = 80;

/** An optional line of text, trimmed, with a missing field read as blank. */
function optionalText() {
	return s.defaulted(
		s
			.string()
			.transform((value) => value.trim())
			.pipe(checks.maxLength(NAME_MAX_LENGTH)),
		"",
	);
}

/** What a new person chose to be called. */
export const OnboardingSchema = s.object({
	displayName: optionalText(),
	username: optionalText(),
});
