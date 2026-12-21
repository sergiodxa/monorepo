/**
 * Two-step sign-in in the account area: whether it is on, what is in use, and the changes a
 * person can make. Each change that weakens it asks for a code first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { TwoStepAccountView as View } from "~/resources/views/account/two-step";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { unsetShownRecoveryCodes } from "~/app/http/middleware/session";
import { TwoStepIntentSchema } from "~/app/http/validators/two-step";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { formatMoment, recoveryCodesLabels, twoStepRefusal } from "~/app/http/view-models/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import {
	issueRecoveryCodes,
	notifyTwoStep,
	readShownRecoveryCodes,
	removeTwoStep,
	startSetup,
	TwoStepError,
	verifyTwoStepProof,
} from "~/app/services/two-step";
import AccountLayout from "~/resources/layouts/account";
import TwoStepAccountView from "~/resources/views/account/two-step";
import routes from "~/routes/web";

/** What the page shows, read from the account and from the codes this browser still holds. */
async function readState(ctx: AppContext): Promise<View.State> {
	let t = ctx.intl.t;
	let subjectId = ctx.subject.id;
	let authenticator = await ctx.models.authenticators.findBySubject(subjectId);
	if (!authenticator) {
		return {
			kind: "off",
			title: t("twoStep.account.off.title"),
			description: t("twoStep.account.off.description"),
			action: t("twoStep.account.off.action"),
		};
	}

	let shown = await readShownRecoveryCodes(subjectId, Date.now());
	if (shown) {
		return {
			kind: "codes",
			title: t("twoStep.codes.title"),
			description: t("twoStep.codes.description"),
			codes: shown,
			labels: {
				...recoveryCodesLabels(ctx, ctx.subject.email_address),
				submit: t("twoStep.codes.done"),
			},
		};
	}

	let left = await ctx.models.recoveryCodes.countBySubject(subjectId);
	let change = (name: "replace" | "newCodes" | "turnOff") => ({
		action: t(`twoStep.account.${name}.action`),
		title: t(`twoStep.account.${name}.title`),
		description: t(`twoStep.account.${name}.description`),
		submit: t(`twoStep.account.${name}.submit`),
	});

	return {
		kind: "on",
		app: {
			name: t("twoStep.account.app.name"),
			help: t("twoStep.account.app.help", {
				date: formatMoment(authenticator.last_used_at, ctx.locale),
			}),
		},
		codes: {
			name: t("twoStep.account.codes.name"),
			help: t("twoStep.account.codes.help", { count: left }),
		},
		changes: {
			replace: change("replace"),
			newCodes: change("newCodes"),
			turnOff: change("turnOff"),
		},
		code: t("twoStep.account.code"),
		cancel: t("twoStep.account.cancel"),
	};
}

/** The dialogs that ask for a code, by the intent their form posts. */
const CODE_INTENTS: readonly View.Intent[] = ["replace", "new-codes", "turn-off"];

/** Renders the page; a refused change comes back in its own dialog, at a 400. */
async function twoStepPage(ctx: AppContext, refusal?: View.Refusal): Promise<Response> {
	let t = ctx.intl.t;
	let reset = await ctx.models.twoStepResets.findCurrent(ctx.subject.id, Date.now());

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "twoStep",
				heading: t("twoStep.account.title"),
				description: t("twoStep.account.description"),
				documentTitle: t("twoStep.account.title"),
			})}
		>
			<TwoStepAccountView
				refusal={refusal ?? null}
				reset={
					reset && {
						message: t("twoStep.account.reset.message", {
							date: formatMoment(reset.opens_at, ctx.locale),
						}),
						cancel: t("twoStep.account.reset.cancel"),
					}
				}
				state={await readState(ctx)}
			/>
		</AccountLayout>,
		{ status: refusal ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Sends the browser back to the page, so a refresh re-runs the GET. */
function backToPage(): Response {
	return redirect(routes.account.twoStep.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.account.twoStep, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/two-step — shows the state. */
		index: async (ctx) => await twoStepPage(ctx),

		/**
		 * POST /account/two-step — makes one change, by `intent`. Replacing the app keeps the
		 * current one working until the new one is confirmed on the setup page.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let subject = ctx.subject;
			let form = await validate(ctx.formData, TwoStepIntentSchema);
			if (isFailure(form)) {
				ctx.log.note("two_step.form_invalid");
				let intent = CODE_INTENTS.find((known) => known === ctx.formData.get("intent"));
				if (!intent) return backToPage();
				let message = twoStepRefusal(ctx, new TwoStepError("invalid"));
				return await twoStepPage(ctx, { intent, message });
			}

			let change = form.data;
			if (change.intent === "codes-saved") {
				unsetShownRecoveryCodes();
				return backToPage();
			}
			if (change.intent === "cancel-reset") {
				await ctx.models.twoStepResets.removeBySubject(subject.id);
				ctx.log.note("two_step.reset_cancelled");
				ctx.audit.person("two_step.reset_cancelled", subject.id);
				return backToPage();
			}

			if (!(await ctx.models.authenticators.findBySubject(subject.id))) return backToPage();

			let now = Date.now();
			let proved = await verifyTwoStepProof(ctx.models, subject.id, change.code, now);
			if (isFailure(proved)) {
				ctx.log.note("two_step.refused", { reason: proved.error.reason, intent: change.intent });
				ctx.audit.person("code.refused", subject.id, { outcome: "refused" });
				return await twoStepPage(ctx, {
					intent: change.intent,
					message: twoStepRefusal(ctx, proved.error),
				});
			}

			if (change.intent === "replace") {
				await startSetup(subject.id, now, true);
				return redirect(routes.account.twoStepSetup.index.href(), {
					status: redirect.Status.SeeOther,
				});
			}

			if (change.intent === "new-codes") {
				await issueRecoveryCodes(ctx.models, subject.id, now);
				await notifyTwoStep(ctx, subject, "recoveryCodesReplaced");
				ctx.log.note("two_step.recovery_codes_replaced");
				ctx.audit.person("two_step.codes_replaced", subject.id);
				return backToPage();
			}

			await removeTwoStep(ctx.models, subject.id);
			unsetShownRecoveryCodes();
			await notifyTwoStep(ctx, subject, "off");
			ctx.log.note("two_step.disabled");
			ctx.audit.person("two_step.disabled", subject.id);
			return backToPage();
		},
	},
});
