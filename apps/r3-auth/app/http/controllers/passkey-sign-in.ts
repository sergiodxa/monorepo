/**
 * POST /authorize/passkey — signs in with a passkey assertion and answers the parked
 * authorization request. A refused assertion shows the sign-in page again with one sentence,
 * whatever the reason. A passkey this server does not hold is also named to the browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import { proveFirstStep } from "~/app/http/responses/held-sign-in";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { signInProblemPage } from "~/app/http/responses/sign-in-problem-page";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import { PasskeySignInSchema } from "~/app/http/validators/passkey";
import { verifyPasskeySignIn } from "~/app/services/passkeys";
import { spendRateLimit } from "~/app/services/rate-limit";
import { countRefusal } from "~/app/services/sign-in-count";
import routes from "~/routes/web";

/**
 * Verifies the assertion against this browser's challenge and completes the sign-in for
 * the passkey's owner. Every attempt spends the per-IP sign-in budget.
 */
export default createAction(routes.passkeySignIn, async (ctx) => {
	let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
	if (limited) return limited;

	let parked = await getParkedSignIn(ctx);
	if (!parked) {
		ctx.log.note("passkey.authz_missing");
		return signInProblemPage(ctx, "expired");
	}

	let form = await validate(ctx.formData, PasskeySignInSchema);
	let subject = isFailure(form) ? null : await verifyPasskeySignIn(ctx, form.data.assertion);

	if (!subject || isFailure(subject)) {
		ctx.log.note("passkey.sign_in_refused", {
			reason: subject && isFailure(subject) ? subject.error.reason : "form",
		});
		await countRefusal(ctx, "pop");
		ctx.audit.stranger("sign_in.refused", {
			clientId: parked.client.id,
			outcome: "refused",
			details: { method: "pop" },
		});
		return signInPage(ctx, parked.client, parked.authz, {
			passkeyError: ctx.intl.t("authorize.errors.passkeyRefused"),
			unknownPasskey: subject && isFailure(subject) ? subject.error.credentialId : null,
			status: 400,
		});
	}

	let { subjectId, addedAt } = subject.data;
	return await completeSubjectSignIn(ctx, parked.authz, proveFirstStep(subjectId, "pop", addedAt));
});
