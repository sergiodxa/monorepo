/**
 * Dashboard per-monitor-type count stat-card fragment controller. Loads only the
 * one monitor table named by `:resource` and renders its `StatCard` directly, with
 * no document shell, so each of the dashboard's count `Frame`s swaps in on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { getTeamHttpSummaries } from "~/app/services/analytics";
import {
	HttpCountCard,
	DnsCountCard,
	TcpCountCard,
	FlowCountCard,
	CronJobCountCard,
} from "~/resources/views/dashboard/cards";
import routes from "~/routes/web";

const RESOURCES = ["http", "dns", "tcp", "flow", "cron-jobs"] as const;

/**
 * GET /app/:team/dashboard/cards/count/:resource — one monitor-type count stat card,
 * fragment-only. HTTP's up/down state lives per-check in Analytics Engine, so its
 * breakdown pairs a summaries query with the team's monitor list for the total.
 */
export default createAction(routes.app.team.dashboard.cards.count, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { resource } = s.parse(s.object({ resource: s.enum_(RESOURCES) }), ctx.params);

		if (resource === "dns") {
			let dnsMonitors = await ctx.models.dnsMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			let dnsCounts = {
				total: dnsMonitors.length,
				ok: dnsMonitors.filter((monitor) => monitor.last_status === "ok").length,
				changed: dnsMonitors.filter((monitor) => monitor.last_status === "changed").length,
				error: dnsMonitors.filter((monitor) => monitor.last_status === "error").length,
			};

			return ctx.render(<DnsCountCard counts={dnsCounts} team={ctx.team} intl={ctx.intl} />);
		}

		if (resource === "tcp") {
			let tcpMonitors = await ctx.models.tcpMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			let tcpCounts = {
				total: tcpMonitors.length,
				up: tcpMonitors.filter((monitor) => monitor.last_status === "up").length,
				down: tcpMonitors.filter(
					(monitor) => monitor.last_status === "down" || monitor.last_status === "timeout",
				).length,
			};

			return ctx.render(<TcpCountCard counts={tcpCounts} team={ctx.team} intl={ctx.intl} />);
		}

		if (resource === "flow") {
			let flowMonitors = await ctx.models.flowMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			let flowCounts = {
				total: flowMonitors.length,
				up: flowMonitors.filter((monitor) => monitor.last_status === "up").length,
				down: flowMonitors.filter((monitor) => monitor.last_status === "down").length,
				/**
				 * Tracked as its own warning-toned dot, since a flow that could not run
				 * signals this app's own visibility gap; keeping it separate
				 * keeps the outage count faithful to the customer's actual flow failures.
				 */
				error: flowMonitors.filter((monitor) => monitor.last_status === "error").length,
			};

			return ctx.render(<FlowCountCard counts={flowCounts} team={ctx.team} intl={ctx.intl} />);
		}

		if (resource === "cron-jobs") {
			let cronJobMonitors = await ctx.models.cronJobMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			let cronCounts = {
				total: cronJobMonitors.length,
				healthy: cronJobMonitors.filter((monitor) => monitor.status === "healthy").length,
				late: cronJobMonitors.filter((monitor) => monitor.status === "late").length,
				missed: cronJobMonitors.filter((monitor) => monitor.status === "missed").length,
			};

			return ctx.render(<CronJobCountCard counts={cronCounts} team={ctx.team} intl={ctx.intl} />);
		}

		let [monitors, summaries] = await Promise.all([
			ctx.models.monitors.inTeam(ctx.team.id).orderBy("created_at", "desc").all(),
			getTeamHttpSummaries(ctx.team.id),
		]);
		let summaryList = isFailure(summaries) ? [] : summaries.data;
		let httpCounts = {
			total: monitors.length,
			up: summaryList.filter((summary) => summary.health === "up").length,
			down: summaryList.filter((summary) => summary.health === "down").length,
		};

		return ctx.render(<HttpCountCard counts={httpCounts} team={ctx.team} intl={ctx.intl} />);
	},
});
