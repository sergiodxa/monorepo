/**
 * POST /authorize/email — takes the address someone is signing in with and picks the next
 * step: the password form when its account has one, and a mailed code for everyone else,
 * new people included. `method=code` asks for the code whichever it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import {
	getEmailCode,
	getPasswordAddress,
	setPasswordAddress,
} from "~/app/http/middleware/session";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { signInProblemPage } from "~/app/http/responses/sign-in-problem-page";
import { EmailCodeRequestSchema } from "~/app/http/validators/email-code";
import { typedValue } from "~/app/http/view-models/typed-value";
import { checkForBot } from "~/app/services/bot-check";
import { requestEmailCode } from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/**
 * Whether an address belongs to an account with a password. The answer decides which step
 * comes next, so it shows; the shared per-IP budget is what keeps it from being read in bulk.
 */
async function hasPassword(ctx: AppContext, address: string): Promise<boolean> {
	let subject = await ctx.models.subjects.findByEmailIgnoringCase(address);
	if (!subject) return false;
	let credential = await ctx.models.credentials.findBySubjectId(subject.id);
	return credential !== null && credential.verified_at !== null;
}

/**
 * Whether this browser already got past the check for bots with an address: it is waiting on a
 * code there, or giving its password. The address's own budget bounds what it can send after.
 */
function wasChecked(address: string): boolean {
	return getEmailCode()?.address === address || getPasswordAddress() === address;
}

/**
 * Moves to the next step and redirects to it, so reloading that page never mails another
 * code. The per-IP budget bounds one caller across many addresses; the address's own budget,
 * kept with its code, bounds mail to one inbox. The check for bots comes before the address is
 * looked up, so a refusal is the same for everyone.
 */
export default createAction(routes.emailCode.request, async (ctx) => {
	let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
	if (limited) return limited;

	let parked = await getParkedSignIn(ctx);
	if (!parked) {
		ctx.log.note("auth.email_code.authz_missing");
		return signInProblemPage(ctx, "expired");
	}

	let result = await validate(ctx.formData, EmailCodeRequestSchema);
	if (isFailure(result)) {
		ctx.log.note("auth.email_code.address_invalid");
		return signInPage(ctx, parked.client, parked.authz, {
			step: { kind: "email", address: typedValue(ctx.formData, "email") },
			error: ctx.intl.t("authorize.errors.emailInvalid"),
			status: 400,
		});
	}

	let botRefusal = wasChecked(result.data.email) ? null : await checkForBot(ctx);
	if (botRefusal) {
		return signInPage(ctx, parked.client, parked.authz, {
			step: { kind: "email", address: typedValue(ctx.formData, "email") },
			botRefusal,
			status: 400,
		});
	}

	if (result.data.method !== "code" && (await hasPassword(ctx, result.data.email))) {
		setPasswordAddress(result.data.email);
		ctx.log.note("auth.password_step");
		return redirect(routes.passwordSignIn.index.href(), { status: redirect.Status.SeeOther });
	}

	await requestEmailCode(ctx, result.data.email);

	return redirect(routes.emailCode.verify.index.href(), { status: redirect.Status.SeeOther });
});
