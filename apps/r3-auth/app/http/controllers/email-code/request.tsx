/**
 * POST /authorize/email — mails a sign-in code for the parked authorization request and
 * moves this browser to the code step. The answer is the same whether or not the address
 * has an account or its send budget is spent, so the form never reveals either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { EmailCodeRequestSchema } from "~/app/http/validators/email-code";
import { requestEmailCode } from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/**
 * Sends the code and redirects to the code form, so reloading that page never mails
 * another. The shared per-IP budget bounds one caller across many addresses; the
 * address's own budget, kept with its code, bounds mail to one inbox.
 */
export default createAction(routes.emailCode.request, async (ctx) => {
	let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
	if (limited) return limited;

	let parked = await getParkedSignIn(ctx);
	if (!parked) {
		ctx.log.note("auth.email_code.authz_missing");
		return badRequest({ message: "Invalid request" });
	}

	let result = await validate(ctx.formData, EmailCodeRequestSchema);
	if (isFailure(result)) {
		ctx.log.note("auth.email_code.address_invalid");
		return signInPage(ctx, parked.client, parked.authz, {
			error: ctx.intl.t("authorize.errors.emailInvalid"),
			status: 400,
		});
	}

	await requestEmailCode(ctx, result.data.email);

	return redirect(routes.emailCode.verify.index.href(), { status: redirect.Status.SeeOther });
});
