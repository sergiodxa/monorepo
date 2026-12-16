/**
 * The sentence shown for a refused emailed code, wherever one is asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { EmailCodeError } from "~/app/services/email-code-sign-in";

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
