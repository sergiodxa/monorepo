/**
 * The recovery codes a setup just issued, shown until the person says they saved them, which
 * also continues the sign-in the setup was part of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createController } from "remix/router";

import { unsetShownRecoveryCodes } from "~/app/http/middleware/session";
import { continueSignIn, startOver } from "~/app/http/responses/held-sign-in";
import { appOf, getHeldTwoStep, twoStepPage } from "~/app/http/responses/two-step-step";
import { recoveryCodesLabels } from "~/app/http/view-models/two-step";
import { readShownRecoveryCodes } from "~/app/services/two-step";
import RecoveryCodesView from "~/resources/views/two-step/recovery-codes";
import routes from "~/routes/web";

export default createController(routes.twoStepCodes, {
	actions: {
		/** GET /authorize/two-step/recovery-codes — shows the codes, the same ones on a reload. */
		index: async (ctx) => {
			let current = await getHeldTwoStep(ctx, "recovery-codes");
			let codes = current && (await readShownRecoveryCodes(current.subject.id, Date.now()));
			if (!current || !codes) return startOver(ctx);

			let title = ctx.intl.t("twoStep.codes.title");
			return twoStepPage(ctx, current.held, {
				title,
				refused: false,
				children: (
					<RecoveryCodesView
						app={appOf(current.held)}
						title={title}
						description={ctx.intl.t("twoStep.codes.description")}
						codes={codes}
						labels={recoveryCodesLabels(ctx, current.subject.email_address)}
					/>
				),
			});
		},

		/** POST /authorize/two-step/recovery-codes — forgets the codes and continues. */
		action: async (ctx) => {
			let current = await getHeldTwoStep(ctx, "recovery-codes");
			if (!current) return startOver(ctx);
			unsetShownRecoveryCodes();
			return await continueSignIn(ctx, current.held.parked.authz, current.held);
		},
	},
});
