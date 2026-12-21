/**
 * Sets an authenticator app up in the middle of a sign-in whose app requires one. There is no
 * way to skip it: leaving the page leaves the sign-in unanswered. Finishing it counts as the
 * second step this time.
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

import { startOver } from "~/app/http/responses/held-sign-in";
import {
	appOf,
	getHeldTwoStep,
	holdForRecoveryCodes,
	twoStepPage,
} from "~/app/http/responses/two-step-step";
import { TwoStepCodeSchema } from "~/app/http/validators/two-step";
import { setupLabels, twoStepRefusal } from "~/app/http/view-models/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import { confirmSetup, getOrStartSetup, TwoStepError } from "~/app/services/two-step";
import OtherAccount from "~/resources/components/other-account";
import TwoStepSetupView from "~/resources/views/two-step/setup";
import routes from "~/routes/web";

/** Renders the QR code of the setup in progress, with why its last code was refused. */
async function setupPage(ctx: AppContext, { held, subject }: HeldTwoStep, error?: string) {
	let t = ctx.intl.t;
	let title = t("twoStep.setup.title");

	return await twoStepPage(ctx, held, {
		title,
		refused: error !== undefined,
		children: (
			<TwoStepSetupView
				app={appOf(held)}
				title={title}
				description={t("twoStep.setup.required", { client: held.parked.client.name })}
				setup={await getOrStartSetup(subject, Date.now())}
				error={error ?? null}
				action={routes.twoStepSetup.action.href()}
				labels={setupLabels(ctx)}
			>
				<OtherAccount>{t("twoStep.otherAccount")}</OtherAccount>
			</TwoStepSetupView>
		),
	});
}

/** Sends a person who already has an authenticator to prove it. */
function toCode(): Response {
	return redirect(routes.twoStep.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.twoStepSetup, {
	actions: {
		/** GET /authorize/two-step/setup — shows the QR code for the held sign-in. */
		index: async (ctx) => {
			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			if (await ctx.models.authenticators.findBySubject(current.subject.id)) return toCode();
			return await setupPage(ctx, current);
		},

		/** POST /authorize/two-step/setup — turns two-step sign-in on once a code matches. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let current = await getHeldTwoStep(ctx);
			if (!current) return startOver(ctx);
			let { held, subject } = current;
			if (await ctx.models.authenticators.findBySubject(subject.id)) return toCode();

			let form = await validate(ctx.formData, TwoStepCodeSchema);
			let confirmed = isFailure(form)
				? null
				: await confirmSetup(ctx, subject, form.data.code.replace(/[\s-]/g, ""));
			if (!confirmed || isFailure(confirmed)) {
				let error = confirmed ? confirmed.error : new TwoStepError("invalid");
				ctx.log.note("two_step.setup_refused", { reason: error.reason });
				ctx.audit.stranger("code.refused", { subjectId: subject.id, outcome: "refused" });
				return await setupPage(ctx, current, twoStepRefusal(ctx, error));
			}

			holdForRecoveryCodes(held);
			return redirect(routes.twoStepCodes.index.href(), { status: redirect.Status.SeeOther });
		},
	},
});
