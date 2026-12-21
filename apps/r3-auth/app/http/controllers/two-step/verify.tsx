/**
 * The second step of a sign-in, for an app that requires it: asks for the code of the
 * person's authenticator app, or a recovery code, and continues to the app. Someone without
 * an authenticator is sent to set one up instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldTwoStep } from "~/app/http/responses/two-step-step";
import type { AppContext } from "~/app/initializers/router";

import { continueSignIn, startOver } from "~/app/http/responses/held-sign-in";
import {
	appOf,
	getHeldTwoStep,
	proveSecondStep,
	twoStepPage,
} from "~/app/http/responses/two-step-step";
import { TwoStepCodeSchema } from "~/app/http/validators/two-step";
import { codeDigits } from "~/app/http/view-models/email-code";
import { twoStepRefusal } from "~/app/http/view-models/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import { countRefusal } from "~/app/services/sign-in-count";
import {
	notifyTwoStep,
	spendRecoveryCode,
	TwoStepError,
	verifyTwoStepCode,
} from "~/app/services/two-step";
import TwoStepView from "~/resources/views/two-step/verify";
import routes from "~/routes/web";

/** Which of the two codes the page asks for, read from its address. */
function usesRecoveryCode(ctx: AppContext): boolean {
	return ctx.url.searchParams.get("method") === "recovery";
}

/** Renders the page, with why the last code was refused when there is a reason. */
function codePage(ctx: AppContext, { held }: HeldTwoStep, error?: string) {
	let t = ctx.intl.t;
	let recovery = usesRecoveryCode(ctx);
	let title = t(recovery ? "twoStep.recovery.title" : "twoStep.verify.title");

	return twoStepPage(ctx, held, {
		title,
		refused: error !== undefined,
		children: (
			<TwoStepView
				app={appOf(held)}
				title={title}
				description={t(recovery ? "twoStep.recovery.description" : "twoStep.verify.description")}
				recovery={recovery}
				error={error ?? null}
				labels={{
					code: t(recovery ? "twoStep.recovery.label" : "twoStep.verify.label"),
					digits: codeDigits(ctx),
					submit: t("twoStep.verify.submit"),
					useRecovery: t("twoStep.verify.useRecovery"),
					useApp: t("twoStep.recovery.useApp"),
					lost: t("twoStep.recovery.lost"),
					otherAccount: t("twoStep.otherAccount"),
				}}
			/>
		),
	});
}

/** Sends a person with no authenticator to set one up. */
function toSetup(): Response {
	return redirect(routes.twoStepSetup.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.twoStep, {
	actions: {
		/** GET /authorize/two-step — asks for a code, or leads to the setup. */
		index: async (ctx) => {
			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			if (!(await ctx.models.authenticators.findBySubject(current.subject.id))) return toSetup();
			return codePage(ctx, current);
		},

		/**
		 * POST /authorize/two-step — checks the code and continues the sign-in. Every guess
		 * spends the per-IP budget and counts against the authenticator's own lock.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			let { held, subject } = current;
			if (!(await ctx.models.authenticators.findBySubject(subject.id))) return toSetup();

			let recovery = usesRecoveryCode(ctx);
			let form = await validate(ctx.formData, TwoStepCodeSchema);
			if (isFailure(form)) {
				ctx.log.note("two_step.form_invalid");
				return codePage(ctx, current, twoStepRefusal(ctx, new TwoStepError("invalid"), recovery));
			}

			let checked = recovery
				? await spendRecoveryCode(ctx.models, subject.id, form.data.code)
				: await verifyTwoStepCode(
						ctx.models,
						subject.id,
						form.data.code.replace(/[\s-]/g, ""),
						Date.now(),
					);
			if (isFailure(checked)) {
				ctx.log.note("two_step.refused", { reason: checked.error.reason, recovery });
				await countRefusal(ctx, "otp");
				ctx.audit.stranger("sign_in.refused", {
					subjectId: subject.id,
					clientId: held.parked.client.id,
					outcome: "refused",
					details: { method: "otp" },
				});
				return codePage(ctx, current, twoStepRefusal(ctx, checked.error, recovery));
			}

			ctx.log.note("two_step.verified", { recovery });
			if (recovery) {
				await notifyTwoStep(ctx, subject, "recoveryCodeUsed");
				ctx.audit.person("two_step.recovery_code_used", subject.id);
			}
			return await continueSignIn(ctx, held.parked.authz, proveSecondStep(held));
		},
	},
});
