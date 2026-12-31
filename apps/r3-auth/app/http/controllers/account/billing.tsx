/**
 * GET /account/billing — hands the signed-in subject to the payment platform's own page, where
 * the cards, invoices and plans of every app they pay for are managed. The platform is asked only
 * when someone opens this, so no other page waits on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import Customer from "~/app/services/customer";
import AccountLayout from "~/resources/layouts/account";
import BillingUnavailableView from "~/resources/views/account/billing-unavailable";
import routes from "~/routes/web";

/**
 * Redirects to the hosted page. When it cannot be opened, the answer says why and what to do: to
 * confirm the address when that is what is missing, and otherwise to try again.
 */
export default createAction(routes.account.billing, {
	middleware: [returnHere, requireSubject, subjectAccess, requireSecondStepWhenOn],
	async handler(ctx) {
		let returnTo = new URL(routes.account.profile.href(), ctx.url).toString();
		let opened = await Customer.openPortal(ctx.billing, ctx.subject, returnTo);
		if (!isFailure(opened)) {
			return redirect(opened.data, { status: redirect.Status.SeeOther });
		}

		let { code, providerCode } = opened.error;
		ctx.log.warn("account.billing_unavailable", { code, provider_code: providerCode });

		let unproved = code === "not_found" && ctx.subject.email_verified_at === null;
		let reason = unproved ? ("unverified" as const) : ("unavailable" as const);
		return ctx.render(
			<AccountLayout
				assets={ctx.assets}
				{...await accountChrome(ctx, {
					documentTitle: ctx.intl.t("billing.documentTitle"),
					heading: ctx.intl.t("billing.title"),
					current: "billing",
				})}
			>
				<BillingUnavailableView
					title={ctx.intl.t(`billing.${reason}.title`)}
					description={ctx.intl.t(`billing.${reason}.description`)}
					action={{
						label: ctx.intl.t(`billing.${reason}.action`),
						href: unproved ? routes.account.profile.href() : routes.account.billing.href(),
					}}
				/>
			</AccountLayout>,
			{ status: unproved ? 403 : 502, headers: { "Cache-Control": "no-store" } },
		);
	},
});
