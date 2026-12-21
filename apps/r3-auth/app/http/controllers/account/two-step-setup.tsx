/**
 * Setting an authenticator app up from the account area, for the first time or in place of
 * the current one. It ends on the account page, which shows the new recovery codes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { Link } from "@sdxc/ui";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { TwoStepCodeSchema } from "~/app/http/validators/two-step";
import { setupLabels, twoStepRefusal } from "~/app/http/view-models/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import { canSetUp, confirmSetup, getOrStartSetup, TwoStepError } from "~/app/services/two-step";
import DocumentLayout from "~/resources/layouts/document";
import TwoStepSetupView from "~/resources/views/two-step/setup";
import routes from "~/routes/web";

/** Renders the QR code of the setup in progress, with why its last code was refused. */
async function setupPage(ctx: AppContext, error?: string): Promise<Response> {
	let t = ctx.intl.t;
	let title = t("twoStep.setup.title");

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<TwoStepSetupView
				title={title}
				description={t("twoStep.setup.description")}
				setup={await getOrStartSetup(ctx.subject, Date.now())}
				error={error ?? null}
				action={routes.account.twoStepSetup.action.href()}
				labels={setupLabels(ctx)}
			>
				<Link href={routes.account.twoStep.index.href()} color="neutral">
					{t("twoStep.setup.cancel")}
				</Link>
			</TwoStepSetupView>
		</DocumentLayout>,
		{ status: error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** Sends the browser to the account page, which shows what there is now. */
function toAccount(): Response {
	return redirect(routes.account.twoStep.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.account.twoStepSetup, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/two-step/setup — shows the QR code, unless one app is already in use. */
		index: async (ctx) => {
			if (!(await canSetUp(ctx.models, ctx.subject.id, Date.now()))) return toAccount();
			return await setupPage(ctx);
		},

		/** POST /account/two-step/setup — turns the app on once a code matches. */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;
			if (!(await canSetUp(ctx.models, ctx.subject.id, Date.now()))) return toAccount();

			let form = await validate(ctx.formData, TwoStepCodeSchema);
			let confirmed = isFailure(form)
				? null
				: await confirmSetup(ctx, ctx.subject, form.data.code.replace(/[\s-]/g, ""));
			if (!confirmed || isFailure(confirmed)) {
				let error = confirmed ? confirmed.error : new TwoStepError("invalid");
				ctx.log.note("two_step.setup_refused", { reason: error.reason });
				ctx.audit.person("code.refused", ctx.subject.id, { outcome: "refused" });
				return await setupPage(ctx, twoStepRefusal(ctx, error));
			}
			return toAccount();
		},
	},
});
