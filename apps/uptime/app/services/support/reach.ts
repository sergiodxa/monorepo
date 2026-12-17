/**
 * What a support visit reaches: the page and form behind every request, each with the ability
 * that opens it. The person's permissions decide that ability, and a page or form this table
 * leaves out is refused whatever they allowed, so a new one starts closed to visitors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnyAbility } from "@sdxc/authz";
import type { MultiMatcher } from "remix/route-pattern/match";
import type { Route } from "remix/routes";

import { createMultiMatcher } from "remix/route-pattern/match";

import type { Permission } from "~/app/policies/permissions";

import abilities from "~/app/policies/abilities";
import { PERMISSIONS } from "~/app/policies/permissions";
import routes from "~/routes/web";

/** A route, or a group of them nested to any depth. */
interface RouteGroup {
	[name: string]: Route | RouteGroup;
}

/** Opens a page to every visit, for the ones that only lead to another page. */
const ALWAYS = Symbol("always");

/** What opens a route to a visit. */
type Opens = AnyAbility | typeof ALWAYS;

const { team } = routes.app;
const { monitor } = routes.actions;

/**
 * Every page and form a visit can reach. A later line wins over an earlier one for the same
 * route, so a group opens for reading first and the pages that change something follow.
 */
const REACH: Array<[Route | RouteGroup, Opens]> = [
	[routes.app.index, ALWAYS],
	[team.index, abilities.monitors.read],
	[routes.actions.setDashboardTab, abilities.monitors.read],

	[team.dashboard, abilities.monitors.read],
	[team.monitors, abilities.monitors.read],
	[team.monitors.new, abilities.monitors.write],
	[team.monitors.edit, abilities.monitors.write],
	[team.monitorsImport, abilities.monitors.write],
	[monitor.http, abilities.monitors.write],
	[monitor.http.delete, abilities.monitors.delete],
	[monitor.http.play, abilities.checks.run],

	[team.dnsMonitors, abilities.dnsMonitors.read],
	[team.dnsMonitors.new, abilities.dnsMonitors.write],
	[team.dnsMonitors.edit, abilities.dnsMonitors.write],
	[team.dnsMonitors.review, abilities.dnsMonitors.write],
	[monitor.dns, abilities.dnsMonitors.write],
	[monitor.dns.delete, abilities.dnsMonitors.delete],
	[monitor.dns.check, abilities.checks.run],

	[team.tcpMonitors, abilities.tcpMonitors.read],
	[team.tcpMonitors.new, abilities.tcpMonitors.write],
	[team.tcpMonitors.edit, abilities.tcpMonitors.write],
	[monitor.tcp, abilities.tcpMonitors.write],
	[monitor.tcp.delete, abilities.tcpMonitors.delete],
	[monitor.tcp.check, abilities.checks.run],

	[team.flowMonitors, abilities.flowMonitors.read],
	[team.flowMonitors.new, abilities.flowMonitors.write],
	[team.flowMonitors.edit, abilities.flowMonitors.write],
	[monitor.flow, abilities.flowMonitors.write],
	[monitor.flow.delete, abilities.flowMonitors.delete],
	[monitor.flow.check, abilities.checks.run],

	[team.cronJobs, abilities.cronJobs.read],
	[team.cronJobs.new, abilities.cronJobs.write],
	[team.cronJobs.edit, abilities.cronJobs.write],
	[routes.actions.cronJob, abilities.cronJobs.write],
	[routes.actions.cronJob.delete, abilities.cronJobs.delete],

	[team.dashboard.quickPing, abilities.ping.trigger],
	[routes.actions.runPing, abilities.ping.trigger],

	[team.reports, abilities.reports.read],

	[team.alerts, abilities.alerts.read],
	[team.alerts.new, abilities.alerts.write],
	[team.alerts.edit, abilities.alerts.write],
	[routes.actions.alert, abilities.alerts.write],

	[team.maintenanceWindows, abilities.maintenance.read],
	[team.maintenanceWindows.new, abilities.maintenance.write],
	[team.maintenanceWindows.edit, abilities.maintenance.write],
	[routes.actions.maintenanceWindow, abilities.maintenance.write],

	[team.statusPages, abilities.statusPages.read],
	[team.statusPages.new, abilities.statusPages.write],
	[team.statusPages.edit, abilities.statusPages.write],
	[team.statusPages.theme, abilities.statusPages.write],
	[routes.actions.statusPage, abilities.statusPages.write],
];

/** Where a visit may land, from the page that shows the most to the one that shows the least. */
const LANDINGS = [
	team.dashboard.index,
	team.statusPages.index,
	team.alerts.index,
	team.maintenanceWindows.index,
];

/**
 * Every route of a group, or the route itself.
 *
 * @yields Each route, in the order the contract declares them
 */
export function* routesIn(node: Route | RouteGroup): Generator<Route> {
	if ("pattern" in node && "method" in node) {
		yield node as Route;
		return;
	}
	for (let child of Object.values(node as RouteGroup)) yield* routesIn(child);
}

/** {@link REACH} as one matcher per method, picking the route the router itself would pick. */
const MATCHERS = new Map<string, MultiMatcher<Opens>>();
for (let [route, opens] of new Map(
	REACH.flatMap(([node, opens]) => [...routesIn(node)].map((route) => [route, opens] as const)),
)) {
	let matcher = MATCHERS.get(route.method) ?? createMultiMatcher<Opens>();
	matcher.add(route.pattern, opens);
	MATCHERS.set(route.method, matcher);
}

/**
 * Whether a visit may make a request that only a signed-in person can make.
 *
 * @param permissions - What the person allowed
 * @param method - The request's method, after the form's `_method` is applied
 * @param url - The address requested, whole or as a path
 * @example visitReaches(visit.permissions, ctx.method, ctx.url);
 */
export function visitReaches(
	permissions: readonly Permission[],
	method: string,
	url: URL | string,
): boolean {
	let opens = MATCHERS.get(method)?.match(url, { baseURL: "https://app.invalid" })?.data;
	if (opens === undefined) return false;
	if (opens === ALWAYS) return true;
	return permissions.some((permission) =>
		(PERMISSIONS[permission] as readonly string[]).includes(opens.name),
	);
}

/**
 * The first page of `teamSlug` a visit can open, and `null` when the permissions open none, as
 * with one that only serves AI tools.
 */
export function visitLanding(permissions: readonly Permission[], teamSlug: string): string | null {
	let hrefs = LANDINGS.map((route) => route.href({ team: teamSlug }));
	return hrefs.find((href) => visitReaches(permissions, "GET", href)) ?? null;
}
