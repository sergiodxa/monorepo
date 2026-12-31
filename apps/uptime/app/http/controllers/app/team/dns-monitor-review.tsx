/**
 * DNS monitor review page controller. GET /app/:team/dns/:monitorId/review — the step
 * between creating a domain monitor and monitoring anything with it: discovery has already
 * written the monitor's records, and here the visitor accepts or declines each one before it
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { DnsZoneFileReport } from "~/resources/views/dns-monitors/review-view";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { withPrefix } from "~/app/services/prefixed-translate";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import DnsMonitorReviewView from "~/resources/views/dns-monitors/review-view";
import routes from "~/routes/web";

/**
 * Session key the create and re-import actions leave their parse report under, read once
 * here and gone. Every parsed line's outcome belongs here, since a rejected or duplicate
 * line's only record of what happened to it is this report.
 */
export const DNS_ZONE_FILE_REPORT = "dnsZoneFileImport";

/** The flash the redirect-after-post pattern leaves behind for one render. */
interface Toast {
	intent: "success" | "error";
	message: string;
}

/**
 * GET /app/:team/dns/:monitorId/review — the discovered-records review screen, rendered at
 * full width since a record's value can run to a several-hundred-character key that a
 * narrower reading column would just wrap and crowd.
 */
export default createAction(routes.app.team.dnsMonitors.review, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);
		let monitor = await ctx.models.dnsMonitors.inTeam(ctx.team.id).where({ id: monitorId }).first();
		if (!monitor) return notFound("Not Found");

		let records = await ctx.models.dnsMonitorRecords.listByMonitor(monitor.id);

		let session = ctx.get(Session);
		let toast = session?.get("toast") as Toast | undefined;
		let report = session?.get(DNS_ZONE_FILE_REPORT) as DnsZoneFileReport | undefined;

		let t = withPrefix(ctx.intl.t, "page.dnsMonitorReview");

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.record", { team: ctx.team.name, name: monitor.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					toast={toast}
					heading={t("header.title", { name: monitor.name })}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dnsMonitors"),
							href: routes.app.team.dnsMonitors.index.href({ team: ctx.team.slug }),
						},
						{
							label: monitor.name,
							href: routes.app.team.dnsMonitors.show.href({
								team: ctx.team.slug,
								monitorId: monitor.id,
							}),
						},
					]}
				>
					<DnsMonitorReviewView
						monitor={monitor}
						records={records}
						report={report}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
