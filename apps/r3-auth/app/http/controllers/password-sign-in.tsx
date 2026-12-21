/**
 * `/authorize/password` — the step for an address whose account has a password: `GET` asks
 * for it, and `POST` checks it and answers the parked authorization request. A code by
 * email stays one click away, so a forgotten password never ends the sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import { getPasswordAddress } from "~/app/http/middleware/session";
import { proveFirstStep, startOver } from "~/app/http/responses/held-sign-in";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import { PasswordSignInSchema } from "~/app/http/validators/password";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { spendRateLimit } from "~/app/services/rate-limit";
import { countRefusal } from "~/app/services/sign-in-count";
import routes from "~/routes/web";

export default createController(routes.passwordSignIn, {
	actions: {
		/** Shows the password form, or starts over when this browser gave no address. */
		index: async (ctx) => {
			let parked = await getParkedSignIn(ctx);
			let address = getPasswordAddress();
			if (!parked || !address) return startOver(ctx);

			return signInPage(ctx, parked.client, parked.authz, { step: { kind: "password", address } });
		},

		/**
		 * Signs the person in. Every attempt spends the per-IP budget, and every refusal shows
		 * the same sentence, whichever part of the pair was wrong.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let parked = await getParkedSignIn(ctx);
			if (!parked) return startOver(ctx);

			let form = await validate(ctx.formData, PasswordSignInSchema);
			if (isFailure(form)) {
				ctx.log.note("auth.password.form_invalid");
				let address = getPasswordAddress();
				if (!address) return startOver(ctx);
				return signInPage(ctx, parked.client, parked.authz, {
					step: { kind: "password", address },
					error: ctx.intl.t("authorize.errors.accessDenied"),
					status: 400,
				});
			}

			let guessed = await spendRateLimit(
				ctx.limiters.login,
				`password:${form.data.email.trim().toLowerCase()}`,
			);
			if (guessed) return guessed;

			let subject = await createOidcProvider(ctx.models).verifyCredential(
				form.data.email,
				form.data.password,
			);

			if (isFailure(subject)) {
				ctx.log.set({ oidc: { error: subject.error.code } });
				ctx.log.note("auth.login_refused");
				await countRefusal(ctx, "pwd");
				ctx.audit.stranger("sign_in.refused", {
					address: form.data.email,
					clientId: parked.client.id,
					outcome: "refused",
					details: { method: "pwd" },
				});
				return signInPage(ctx, parked.client, parked.authz, {
					step: { kind: "password", address: form.data.email },
					error: ctx.intl.t("authorize.errors.accessDenied"),
					status: 400,
				});
			}

			return await completeSubjectSignIn(ctx, parked.authz, proveFirstStep(subject.data, "pwd"));
		},
	},
});
