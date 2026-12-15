/**
 * The code step of sign-in by email: `GET` shows the code form for the address this
 * browser asked a code for, and `POST` checks the typed code, resolves the address to its
 * subject, and answers the parked authorization request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest } from "@sdxc/http/response/json";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { ParkedSignIn } from "~/app/http/responses/sign-in-page";
import type { AppContext } from "~/app/initializers/router";
import type { EmailCodeError } from "~/app/services/email-code-sign-in";

import { getEmailCode, unsetEmailCode } from "~/app/http/middleware/session";
import { completeSignInOfferingPasskey } from "~/app/http/responses/passkey-offer";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { authorizationError } from "~/app/http/responses/subject-sign-in";
import { EmailCodeVerifySchema } from "~/app/http/validators/email-code";
import { resolveEmailSubject, verifyEmailCode } from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/**
 * The sentence the code form shows for a refused code. A wrong code says how many tries
 * are left, so a person knows when to ask for a new one before the code is gone.
 */
function refusalMessage(ctx: AppContext, error: EmailCodeError): string {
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

/** The code form for an address, with an error above it when re-rendered after a refusal. */
function codePage(ctx: AppContext, parked: ParkedSignIn, address: string, error?: string) {
	return signInPage(ctx, parked.client, parked.authz, {
		step: { kind: "code", address },
		error,
		status: error ? 400 : 200,
	});
}

export default createController(routes.emailCode.verify, {
	actions: {
		/**
		 * Shows the code form, or the first step when this browser has no code pending, such
		 * as after the person cancelled or the session was replaced.
		 */
		index: async (ctx) => {
			let parked = await getParkedSignIn(ctx);
			if (!parked) return badRequest({ message: "Invalid request" });

			let pending = getEmailCode();
			if (!pending) return signInPage(ctx, parked.client, parked.authz);

			return codePage(ctx, parked, pending.address);
		},

		/**
		 * Checks the code and signs the person in. Every guess spends the per-IP budget and
		 * the code's own attempts, so neither many addresses nor one can be brute-forced. A
		 * subject that cannot be stored goes back to the relying party as a server error.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let parked = await getParkedSignIn(ctx);
			if (!parked) return badRequest({ message: "Invalid request" });

			let pending = getEmailCode();
			if (!pending) return signInPage(ctx, parked.client, parked.authz);

			let form = await validate(ctx.formData, EmailCodeVerifySchema);
			if (isFailure(form)) {
				ctx.log.note("auth.email_code.form_invalid");
				return codePage(ctx, parked, pending.address, ctx.intl.t("authorize.errors.codeFormat"));
			}

			let verified = await verifyEmailCode(ctx.models, pending, form.data.code, Date.now());
			if (isFailure(verified)) {
				ctx.log.note("auth.email_code.refused", { reason: verified.error.reason });
				return codePage(ctx, parked, pending.address, refusalMessage(ctx, verified.error));
			}

			unsetEmailCode();
			ctx.log.note("auth.email_code.verified");

			let subject = await resolveEmailSubject(ctx.models, ctx.billing, pending.address);
			if (isFailure(subject)) {
				ctx.log.warn("auth.email_code.subject_unresolved", { error: subject.error.message });
				return await authorizationError(ctx, parked.authz, {
					code: "server_error",
					description: ctx.intl.t("authorize.errors.serverError"),
				});
			}

			return await completeSignInOfferingPasskey(ctx, parked.authz, subject.data);
		},
	},
});
