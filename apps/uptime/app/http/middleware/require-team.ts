/**
 * Route guard resolving the `:team` URL param to a team the current viewer belongs to.
 * Attaches `ctx.team` and `ctx.membership` for downstream handlers, and responds 404
 * (never a redirect or 403) when the team doesn't exist or the viewer isn't a member,
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { notFound } from "@sdxc/http/response/html";
import { currentLog } from "@sdxc/logger";

import type { VisitSession } from "~/app/services/support/visit";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { getViewer } from "~/app/http/middleware/auth";
import { apportionCostByTeam } from "~/app/services/cost";

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		team: SelectTeam;
		membership: SelectMembership;
		teams: SelectTeam[];
		/** The support visit this request belongs to, absent for anyone acting as themselves. */
		visit?: VisitSession;
	}
}

/**
 * Resolves `:team` to a team the current viewer is a member of, looking up the
 * viewer's teams concurrently since that lookup is independent of it, and
 * apportioning the cost of all three lookups to the resolved team.
 *
 * @returns The downstream response, or a 404 when the team is missing or the viewer is not a member.
 * @example
 * router.map(routes.app.team, { middleware: [requireUser, requireTeam], actions });
 */
export let requireTeam: Middleware = async (ctx, next) => {
	let idOrSlug = ctx.params.team!;

	let viewer = getViewer();
	if (!viewer) return notFound("Not Found");

	let [team, teams] = await Promise.all([
		ctx.models.teams.findByIdOrSlug(idOrSlug),
		ctx.models.teams.listForSubject(viewer.id),
	]);
	if (!team) return notFound("Not Found");

	let membership = await ctx.models.memberships.findFor(team.id, viewer.id);
	if (!membership) return notFound("Not Found");

	ctx.team = team;
	ctx.membership = membership;
	ctx.teams = teams;
	ctx.visit = viewer.visit;

	/**
	 * Attributes the whole invocation to the team it resolved, so a question about one
	 * team is a filter rather than a scan, and the handlers under this guard record
	 * only what they alone know.
	 */
	currentLog()?.set({ team: { id: team.id, role: membership.role } });

	apportionCostByTeam([team.id]);

	return next();
};

export default requireTeam;
