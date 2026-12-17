/**
 * What every code field says: the name of each of its boxes, and why an emailed code was
 * refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { EmailCodeError } from "~/app/services/email-code-sign-in";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";

/** The name of each box of a code field, for someone who hears the page. */
export function codeDigits(ctx: AppContext): string[] {
	return Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
		ctx.intl.t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
	);
}

/**
 * A wrong code says how many tries are left, so a person knows when to ask for a new one
 * before the code is gone.
 */
export function emailCodeRefusal(ctx: AppContext, error: EmailCodeError): string {
	switch (error.reason) {
		case "invalid":
			return ctx.intl.t("authorize.errors.codeInvalid", { attempts: error.attemptsLeft });
		case "exhausted":
			return ctx.intl.t("authorize.errors.codeExhausted");
		case "expired":
			return ctx.intl.t("authorize.errors.codeExpired");
		case "missing":
			return ctx.intl.t("authorize.errors.codeMissing");
	}
}
