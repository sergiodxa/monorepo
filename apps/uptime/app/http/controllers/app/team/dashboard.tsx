/**
 * Team dashboard controller. Resolves the monitor-type tab from `?tab=`, falling back to
 * the persisted cookie then "http", and persists the choice back to the cookie. Every card
 * and the panel stream in through their own frames behind skeletons of the same shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { iife } from "@sdxc/iife";
import { flex, gap, hidden, items } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { pulse } from "@sdxc/ui/animations";
import { Skeleton } from "@sdxc/ui/app";
import { Frame } from "remix/component";
import { getContext } from "remix/middleware/async-context";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { DashboardTab } from "~/resources/views/dashboard/panel";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { dashboardTab as dashboardTabCookie } from "~/app/initializers/cookies";
import {
	isCheckoutReturn,
	takeFirstSubscription,
	withoutCheckoutReturn,
} from "~/app/services/first-subscription";
import SubscriptionStart from "~/resources/components/subscription-start";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import DashboardOverview from "~/resources/views/dashboard/overview";
import { refreshInterval } from "~/resources/views/dashboard/panel";
import routes from "~/routes/web";

const DASHBOARD_TABS: readonly DashboardTab[] = ["http", "dns", "tcp", "cron-jobs"];

function isDashboardTab(value: string | null): value is DashboardTab {
	return value !== null && (DASHBOARD_TABS as readonly string[]).includes(value);
}

interface Toast {
	intent: "success" | "error";
	message: string;
}

/**
 * GET /app/:team/dashboard — the team's overview. The `refresh` interval in the URL reaches
 * the panel's frame, so an interval chosen there survives a reload and a tab switch. An owner
 * back from their first checkout is celebrated once; any other marked address goes to the plain one.
 */
export default createAction(routes.app.team.dashboard.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let session = ctx.get(Session);
		let pageUrl = withoutCheckoutReturn(ctx.url);
		let firstSubscription = await iife(async () => {
			if (!isCheckoutReturn(ctx.url)) return "none";
			if (viewer.id !== ctx.team.owner_id) return "none";
			return await takeFirstSubscription(session, ctx.models, ctx.team.owner_id);
		});
		if (isCheckoutReturn(ctx.url) && firstSubscription === "none") {
			return redirect(pageUrl, { status: redirect.Status.SeeOther });
		}

		let cookieTab = await dashboardTabCookie.parse(ctx.request.headers.get("Cookie"));
		let queryTab = ctx.url.searchParams.get("tab");
		let tab = iife((): DashboardTab => {
			if (isDashboardTab(queryTab)) return queryTab;
			if (isDashboardTab(cookieTab)) return cookieTab;
			return "http";
		});
		let refresh = refreshInterval(ctx.url.searchParams.get("refresh"));

		let toast = session?.get("toast") as Toast | undefined;
		if (firstSubscription === "confirmed") {
			toast = {
				intent: "success",
				message: ctx.intl.t("page.dashboard.monitoringOn", { team: ctx.team.name }),
			};
		}

		let headers = new Headers();
		headers.set("Set-Cookie", await dashboardTabCookie.serialize(tab));

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.dashboard", { team: ctx.team.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.dashboard.header.title")}
					actions={
						/**
						 * The fallback mirrors the bar's own two controls at the height they render at,
						 * shown only where the bar is a header row (768px and up); below that width the
						 * quick check lives in a popover behind an icon button instead.
						 */
						<Frame
							name="dashboard-quick-ping"
							src={routes.app.team.dashboard.quickPing.href({ team: ctx.team.slug })}
							fallback={
								<div
									mix={[hidden(), gap("8px"), items("center"), media("(min-width: 768px)", flex())]}
								>
									<Skeleton style={{ inlineSize: "240px", blockSize: "2.5rem" }} mix={[pulse()]} />
									<Skeleton style={{ inlineSize: "104px", blockSize: "2.5rem" }} mix={[pulse()]} />
								</div>
							}
						/>
					}
					toast={toast}
				>
					{firstSubscription === "none" ? null : (
						<SubscriptionStart
							phase={firstSubscription}
							statusUrl={routes.app.team.subscriptionStatus.href({ team: ctx.team.slug })}
							pageUrl={pageUrl}
						/>
					)}

					<DashboardOverview tab={tab} refresh={refresh} team={ctx.team} intl={ctx.intl} />
				</AppShell>
			</DocumentLayout>,
			{ headers },
		);
	},
});
