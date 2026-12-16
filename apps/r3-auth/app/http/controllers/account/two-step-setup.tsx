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
import { maxIs } from "@sdxc/u/size";
import { SettingsSection } from "@sdxc/ui/app";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { TwoStepCodeSchema } from "~/app/http/validators/two-step";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { setupLabels, twoStepRefusal } from "~/app/http/view-models/two-step";
import { spendRateLimit } from "~/app/services/rate-limit";
import { canSetUp, confirmSetup, getOrStartSetup, TwoStepError } from "~/app/services/two-step";
import TwoStepSetupForm from "~/resources/components/two-step-setup-form";
import AccountLayout from "~/resources/layouts/account";
import routes from "~/routes/web";

/** Widest the form gets, so the QR code and the field stay one column on a wide page. */
const FORM_MEASURE = "22rem";

/** Renders the QR code of the setup in progress, with why its last code was refused. */
async function setupPage(ctx: AppContext, error?: string): Promise<Response> {
	let t = ctx.intl.t;

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...accountChrome(ctx, {
				current: "twoStep",
				heading: t("twoStep.setup.title"),
				description: t("twoStep.setup.description"),
				documentTitle: t("twoStep.setup.title"),
				parent: {
					label: t("twoStep.account.title"),
					href: routes.account.twoStep.index.href(),
				},
			})}
		>
			<SettingsSection save="none">
				<SettingsSection.Card>
					<SettingsSection.Row layout="stacked">
						<div mix={[maxIs(FORM_MEASURE)]}>
							<TwoStepSetupForm
								action={routes.account.twoStepSetup.action.href()}
								setup={await getOrStartSetup(ctx.subject, Date.now())}
								error={error ?? null}
								labels={setupLabels(ctx)}
							/>
						</div>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		</AccountLayout>,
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
				return await setupPage(ctx, twoStepRefusal(ctx, error));
			}
			return toAccount();
		},
	},
});
