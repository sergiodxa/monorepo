/**
 * Flow monitor detail page results fragment controller. GET
 * /app/:team/flows/:monitorId/cards/results — loads the monitor's recent runs once and
 * renders the stat cards, marked source, and run table as a bare fragment the results
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import FlowMonitorResults from "~/resources/views/flow-monitors/results";
import routes from "~/routes/web";

/** GET /app/:team/flows/:monitorId/cards/results — a flow's run-derived stats, source and runs. */
export default createAction(routes.app.team.flowMonitors.cards.results, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);

		let monitor = await ctx.models.flowMonitors
			.inTeam(ctx.team.id)
			.where({ id: monitorId })
			.first();
		if (!monitor) return notFound("Not Found");

		let results = await ctx.models.flowMonitorResults.recent(monitor.id);
		return ctx.render(
			<FlowMonitorResults
				monitor={monitor}
				results={results}
				team={ctx.team}
				intl={ctx.intl}
				locale={ctx.locale}
			/>,
		);
	},
});
