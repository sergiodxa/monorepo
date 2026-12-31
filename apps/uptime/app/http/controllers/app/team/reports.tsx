/**
 * Report builder page controller. Requires `requireUser` + `requireTeam`. The form is a
 * `GET` whose submit buttons point `formaction` at each report's download, or at a ZIP of
 * both, so choosing a range, monitors and format and pressing one downloads with no JavaScript.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { getYesterdayDateUtc } from "~/app/models/monitor-daily-stats";
import { withPrefix } from "~/app/services/prefixed-translate";
import { presetRange } from "~/app/services/reports/range";
import { isSubmitted, resolveReportRequest } from "~/app/services/reports/request";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import ReportBuilderView from "~/resources/views/reports/builder";
import routes from "~/routes/web";

/**
 * GET /app/:team/reports — the builder. A query the download rejected comes back here with
 * its fields intact and the problem above them, answered as 400; a first visit starts on last
 * month in the spreadsheet format.
 */
export default createAction(routes.app.team.reports.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let t = withPrefix(ctx.intl.t, "page.reports");
		let params = ctx.url.searchParams;
		let request = await resolveReportRequest(ctx.models, ctx.team.id, params);
		let problem = isFailure(request) && isSubmitted(params) ? request.error.problem : null;

		let fallback = presetRange("lastMonth");
		let values = isFailure(request)
			? {
					from: params.get("from") ?? fallback.from,
					to: params.get("to") ?? fallback.to,
					monitors: params.get("monitors") ?? "all",
					dialect: params.get("dialect") === "standard" ? "standard" : "spreadsheet",
				}
			: {
					from: request.data.range.from,
					to: request.data.range.to,
					monitors: request.data.monitors,
					dialect: request.data.dialect,
				};

		let statusPages = await ctx.models.statusPages
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();
		let yesterday = getYesterdayDateUtc();
		let team = ctx.team.slug;

		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${t("header.title")}`}>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("header.title")}
					description={t("header.description")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team }),
						},
					]}
				>
					<ReportBuilderView
						values={values}
						problem={problem}
						statusPages={statusPages}
						yesterday={yesterday}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>,
			{ status: problem ? 400 : 200 },
		);
	},
});
