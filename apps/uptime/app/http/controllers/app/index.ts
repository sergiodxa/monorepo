/**
 * `/app` entry redirect. Sends a signed-in viewer to their first team's URL. Requires
 * `requireUser`, so a viewer is always present here; requiring at least one team is a
 * safe assumption because sign-in always provisions or joins one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import visitRefused from "~/app/http/controllers/visit-refused";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { visitLanding } from "~/app/services/support/reach";
import routes from "~/routes/web";

/** GET /app — redirects to the viewer's team, or to the first page a support visit can open. */
export default createAction(routes.app.index, {
	middleware: [requireUser],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let teams = await ctx.models.teams.listForSubject(viewer.id);
		let firstTeam = teams[0];
		if (!firstTeam) throw new Error(`Viewer ${viewer.id} has no team membership`);

		if (viewer.visit) {
			let landing = visitLanding(viewer.visit.permissions, firstTeam.slug);
			if (landing === null) return visitRefused(ctx, viewer.email || viewer.name);
			return redirect(landing, { status: redirect.Status.SeeOther });
		}

		return redirect(routes.app.team.index.href({ team: firstTeam.slug }), {
			status: redirect.Status.SeeOther,
		});
	},
});
