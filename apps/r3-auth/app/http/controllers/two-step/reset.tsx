/**
 * Resets an authenticator app its person lost, with no recovery code left either. It always
 * starts with a code sent to their inbox, and then resets at once or starts the wait, as the
 * sign-in they are in the middle of allows.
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

import { getEmailCode, unsetEmailCode } from "~/app/http/middleware/session";
import { startOver } from "~/app/http/responses/held-sign-in";
import { appOf, getHeldTwoStep, twoStepPage } from "~/app/http/responses/two-step-step";
import { EmailCodeVerifySchema, MailedCodeSchema } from "~/app/http/validators/email-code";
import { codeDigits, emailCodeRefusal } from "~/app/http/view-models/email-code";
import { formatDay, formatMoment } from "~/app/http/view-models/two-step";
import {
	normalizeEmailAddress,
	requestEmailCode,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { spendRateLimit } from "~/app/services/rate-limit";
import { passkeyVouches, requestTwoStepReset } from "~/app/services/two-step-reset";
import TwoStepResetView from "~/resources/views/two-step/reset";
import routes from "~/routes/web";

/**
 * Renders whichever part the reset is at: waiting for its day, waiting for the emailed code,
 * or about to start. A reset that is already running says when it opens and asks for nothing.
 */
async function resetPage(ctx: AppContext, { held, subject }: HeldTwoStep, error?: string) {
	let t = ctx.intl.t;
	let now = Date.now();
	let vouched = passkeyVouches(held.passkeySince, now);
	let reset = await ctx.models.twoStepResets.findCurrent(subject.id, now);
	let opensAt = !vouched && reset && reset.opens_at > now ? reset.opens_at : null;
	let sent = getEmailCode("two-step-reset") !== null;
	let immediate = vouched || reset !== null;

	let title = t("twoStep.reset.title");
	let description = t(immediate ? "twoStep.reset.now" : "twoStep.reset.later");
	if (sent) description = t("twoStep.reset.sent", { address: subject.email_address });
	let step: "start" | "code" | "waiting" = sent ? "code" : "start";
	if (opensAt !== null) {
		step = "waiting";
		title = t("twoStep.reset.waiting.title", { day: formatDay(opensAt, ctx.locale) });
		description = t("twoStep.reset.waiting.description");
	}

	return await twoStepPage(ctx, held, {
		title,
		refused: error !== undefined,
		children: (
			<TwoStepResetView
				app={appOf(held)}
				title={title}
				description={description}
				step={step}
				error={error ?? null}
				waiting={{
					confirmed: t("twoStep.reset.waiting.confirmed"),
					wait: t("twoStep.reset.waiting.wait", {
						date: formatMoment(opensAt ?? now, ctx.locale),
					}),
					stop: t("twoStep.reset.waiting.stop"),
					again: t("twoStep.reset.waiting.again"),
					choose: t("twoStep.reset.waiting.choose", {
						recovery: t("twoStep.verify.useRecovery"),
						lost: t("twoStep.recovery.lost"),
					}),
				}}
				labels={{
					send: t("twoStep.reset.send"),
					resend: t("authorize.forms.emailCode.resend"),
					code: t("twoStep.verify.label"),
					digits: codeDigits(ctx),
					submit: t("twoStep.reset.submit"),
					back: t("twoStep.reset.back"),
				}}
			/>
		),
	});
}

/** Sends the browser to a page of the second step, so a refresh re-runs a GET. */
function goTo(href: string): Response {
	return redirect(href, { status: redirect.Status.SeeOther });
}

export default createController(routes.twoStepReset, {
	actions: {
		/** GET /authorize/two-step/reset — explains the reset, or says when it opens. */
		index: async (ctx) => {
			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			if (!(await ctx.models.authenticators.findBySubject(current.subject.id))) {
				return goTo(routes.twoStepSetup.index.href());
			}
			return await resetPage(ctx, current);
		},

		/**
		 * POST /authorize/two-step/reset — mails the code, or checks it and resets. A finished
		 * reset leads straight to setting up the new app, since this sign-in still needs one.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			let { held, subject } = current;
			let address = normalizeEmailAddress(subject.email_address);

			let form = await validate(ctx.formData, MailedCodeSchema);
			if (isFailure(form)) {
				ctx.log.note("two_step.reset_form_invalid");
				return await resetPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			if (form.data.intent === "send") {
				await requestEmailCode(ctx, address, "two-step-reset");
				return goTo(routes.twoStepReset.index.href());
			}

			let pending = getEmailCode("two-step-reset");
			if (!pending || pending.address !== address) return goTo(routes.twoStepReset.index.href());

			let typed = await validate({ code: form.data.code }, EmailCodeVerifySchema);
			if (isFailure(typed)) {
				return await resetPage(ctx, current, ctx.intl.t("authorize.errors.codeFormat"));
			}

			let verified = await verifyEmailCode(ctx.models, pending, typed.data.code, Date.now());
			if (isFailure(verified)) {
				ctx.log.note("two_step.reset_code_refused", { reason: verified.error.reason });
				ctx.audit.stranger("code.refused", { subjectId: subject.id, outcome: "refused" });
				return await resetPage(ctx, current, emailCodeRefusal(ctx, verified.error));
			}

			unsetEmailCode();
			let outcome = await requestTwoStepReset(ctx, {
				id: subject.id,
				email_address: subject.email_address,
				passkeySince: held.passkeySince,
			});
			return goTo(
				outcome.done ? routes.twoStepSetup.index.href() : routes.twoStepReset.index.href(),
			);
		},
	},
});
