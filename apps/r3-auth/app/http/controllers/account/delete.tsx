/**
 * `/account/delete` — what deleting the signed-in account takes with it, and the button that
 * starts the wait. Someone with a plan that renews cancels it first, so nothing keeps charging
 * a person who can no longer open what they pay for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { DeleteAccountView as View } from "~/resources/views/account/delete";

import subjectAccess from "~/app/http/middleware/access";
import { requireRecentSignIn } from "~/app/http/middleware/require-recent-sign-in";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { returnHere } from "~/app/http/middleware/return-here";
import { destroySession, unsetTokens } from "~/app/http/middleware/session";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { formatMoment } from "~/app/http/view-models/two-step";
import { requestDeletion } from "~/app/services/account-deletion";
import Customer from "~/app/services/customer";
import { logoSrc } from "~/app/services/logo-url";
import { spendRateLimit } from "~/app/services/rate-limit";
import { hearsSecurityEvents } from "~/app/services/security-events";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import AccountLayout from "~/resources/layouts/account";
import DocumentLayout from "~/resources/layouts/document";
import DeleteAccountView from "~/resources/views/account/delete";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

/** What billing says about deleting: nothing in the way, a plan to cancel, or no answer. */
interface BillingCheck {
	blocker: View.Blocker | null;
	/** Whether the person ever bought anything, so past invoices stay behind. */
	invoices: boolean;
}

/**
 * Asks billing whether something would keep charging this person. No answer stops the deletion
 * too, since a plan nobody can open anymore is worse than waiting a few minutes.
 */
async function checkBilling(ctx: AppContext): Promise<BillingCheck> {
	let t = ctx.intl.t;
	let plan = await Customer.findPlan(ctx.billing, ctx.subject);
	if (isFailure(plan)) {
		ctx.log.warn("account.deletion_billing_unknown", { code: plan.error.code });
		return {
			invoices: false,
			blocker: {
				title: t("deleteAccount.unknownPlan.title"),
				description: t("deleteAccount.unknownPlan.description"),
				action: {
					label: t("deleteAccount.unknownPlan.action"),
					href: routes.account.delete.index.href(),
				},
			},
		};
	}
	return {
		invoices: plan.data.customer,
		blocker: plan.data.renews
			? {
					title: t("deleteAccount.plan.title"),
					description: t("deleteAccount.plan.description"),
					action: { label: t("deleteAccount.plan.action"), href: routes.account.billing.href() },
				}
			: null,
	};
}

/** The apps the person allowed, each saying whether it will be asked to delete what it has. */
async function readApps(ctx: AppContext): Promise<View.App[]> {
	let t = ctx.intl.t;
	let grants = await ctx.models.grants.findBySubjectId(ctx.subject.id);
	let apps = grants.filter((grant) => grant.client_id !== AUTH_SERVER_CLIENT_ID);
	return await Promise.all(
		apps.map(async ({ client_id, client }) => ({
			id: client_id,
			name: client?.name ?? client_id,
			logoUrl: client ? logoSrc(client) : null,
			data: t(
				client && (await hearsSecurityEvents(client))
					? "deleteAccount.apps.told"
					: "deleteAccount.apps.untold",
			),
		})),
	);
}

/**
 * Renders the page, with the button left out while something is in the way. Billing and the apps
 * are asked at the same time, so the page waits for the slowest of them and no longer.
 */
async function deletePage(
	ctx: AppContext,
	checking: BillingCheck | Promise<BillingCheck>,
	status = 200,
) {
	let t = ctx.intl.t;
	let [{ blocker, invoices }, apps] = await Promise.all([checking, readApps(ctx)]);
	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "profile",
				heading: t("deleteAccount.title"),
				description: t("deleteAccount.description"),
				documentTitle: t("deleteAccount.title"),
				parent: { label: t("profile.title"), href: routes.account.profile.href() },
			})}
		>
			<DeleteAccountView
				blocker={blocker}
				apps={{
					title: t("deleteAccount.apps.title"),
					description: t("deleteAccount.apps.description"),
					none: t("deleteAccount.apps.none"),
					items: apps,
				}}
				own={{
					title: t("deleteAccount.own.title"),
					items: [
						t("deleteAccount.own.details"),
						t("deleteAccount.own.access"),
						t("deleteAccount.own.tools"),
					],
					download: t("deleteAccount.own.download"),
					note: invoices ? t("deleteAccount.own.invoices") : null,
				}}
				submit={t("deleteAccount.submit")}
				cancel={t("deleteAccount.cancel")}
			/>
		</AccountLayout>,
		{ status, headers: { "Cache-Control": "private, no-store" } },
	);
}

export default createController(routes.account.delete, {
	middleware: [
		returnHere,
		requireSubject,
		subjectAccess,
		requireRecentSignIn,
		requireSecondStepWhenOn,
	],
	actions: {
		/** GET /account/delete — what goes, or what has to be settled first. */
		index: async (ctx) => await deletePage(ctx, checkBilling(ctx)),

		/**
		 * POST /account/delete — starts the wait and signs out everywhere. Billing is asked again
		 * before that, since a plan may have started while the page was open.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let billing = await checkBilling(ctx);
			if (billing.blocker) return await deletePage(ctx, billing, 409);

			let date = formatMoment(await requestDeletion(ctx), ctx.locale);
			let t = ctx.intl.t;
			let response = await ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={t("deleteAccount.requested.title")}
					clientRuntime={false}
				>
					<NoticeView
						title={t("deleteAccount.requested.title")}
						description={t("deleteAccount.requested.description", { date })}
						action={{
							label: t("deleteAccount.requested.action"),
							href: routes.account.profile.href(),
						}}
					/>
				</DocumentLayout>,
				{ headers: { "Cache-Control": "no-store", "Clear-Site-Data": '"cookies"' } },
			);
			ctx.visit.end();
			unsetTokens();
			destroySession();
			return response;
		},
	},
});
