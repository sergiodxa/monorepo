/**
 * What a support visit reaches: every route of the app, each one opened to the permissions it
 * asks for, open to every visit, or kept for the reader alone. A route this table leaves out is
 * refused whatever the reader allowed, so a new one starts closed to visitors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MultiMatcher } from "remix/route-pattern/match";
import type { Route } from "remix/routes";

import { createMultiMatcher } from "remix/route-pattern/match";

import type { Permission } from "~/app/policies/permissions";

import { covers } from "~/app/policies/permissions";
import routes from "~/routes/web";

/** A route, or a group of them nested to any depth. */
interface RouteGroup {
	[name: string]: Route | RouteGroup;
}

/**
 * What opens a route to a visit: holding every permission listed, nothing at all for a page
 * anybody may read or the way out of the visit, or no permission whatsoever.
 */
export type Opens = readonly Permission[] | "everyone" | "nobody";

/**
 * Every route, and what opens it to a visit. A route is listed once, in a group or by itself,
 * and one that shows posts as part of doing something else asks for reading them too.
 */
const REACH: Array<[Route | RouteGroup, Opens]> = [
	[routes.home, "everyone"],
	[routes.auth, "everyone"],
	[routes.supportVisit, "everyone"],
	[routes.logout, "everyone"],
	[routes.marketing, "everyone"],
	[routes.docs.index, "everyone"],
	[routes.docs.show, "everyone"],
	[routes.media, "everyone"],
	[routes.health, "everyone"],
	[routes.mcpMetadata, "everyone"],

	[routes.reading.index, ["posts:read"]],
	[routes.post, ["posts:read"]],
	[routes.saved, ["posts:read"]],
	[routes.tag, ["posts:read"]],
	[routes.readAll, ["posts:write"]],
	[routes.items.read, ["posts:write"]],
	[routes.items.save, ["posts:write"]],
	[routes.tags, ["posts:write"]],
	[routes.searches, ["posts:write"]],
	[routes.feeds.read, ["posts:write"]],

	[routes.sidebar, ["feeds:read"]],
	[routes.feed, ["posts:read", "feeds:read"]],
	[routes.folder, ["posts:read", "feeds:read"]],
	[routes.reading.action, ["posts:read", "feeds:write"]],
	[routes.folders, ["feeds:write"]],
	[routes.feeds.refresh, ["feeds:write"]],
	[routes.feeds.refreshAll, ["feeds:write"]],
	[routes.feeds.velocity, ["feeds:write"]],
	[routes.feeds.pin, ["feeds:write"]],
	[routes.feeds.notify, ["feeds:write"]],
	[routes.feeds.linkParameters, ["feeds:write"]],
	[routes.feeds.unfollow, ["feeds:delete"]],

	[routes.rules.index, ["filters:read"]],
	[routes.rules.action, ["filters:write"]],
	[routes.rule.update, ["filters:write"]],
	[routes.rule.delete, ["filters:write"]],
	[routes.rule.apply, ["filters:write", "posts:write"]],

	/** Following a title marks the post read, which nobody looking at a list expects of them. */
	[routes.items.open, "nobody"],
	[routes.settings, "nobody"],
	[routes.appearance, "nobody"],
	[routes.notifications, "nobody"],
	[routes.unsubscribe, "nobody"],
	[routes.dataExport, "nobody"],
	[routes.feeds.export, "nobody"],
	[routes.feeds.import, "nobody"],
	[routes.tokens, "nobody"],
	[routes.mcp, "nobody"],
	[routes.billing, "nobody"],
	[routes.support, "nobody"],
	[routes.docs.feedback, "nobody"],
	[routes.webhooks, "nobody"],
	[routes.securityEvents, "nobody"],
	[routes.websub, "nobody"],
	[routes.devLogin, "nobody"],
];

/** Where a visit may land, from the page that shows the most to the one that shows the least. */
const LANDINGS = [routes.reading.index, routes.rules.index];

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

/** {@link REACH} with every group spread into its routes. */
export const ROUTE_REACH: ReadonlyMap<Route, Opens> = new Map(
	REACH.flatMap(([node, opens]) => [...routesIn(node)].map((route) => [route, opens] as const)),
);

/** {@link ROUTE_REACH} as one matcher per method, picking the route the router itself would pick. */
const MATCHERS = new Map<string, MultiMatcher<Opens>>();
for (let [route, opens] of ROUTE_REACH) {
	let matcher = MATCHERS.get(route.method) ?? createMultiMatcher<Opens>();
	matcher.add(route.pattern, opens);
	MATCHERS.set(route.method, matcher);
}

/**
 * Whether a visit may make a request.
 *
 * @param permissions - What the reader allowed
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
	if (opens === undefined || opens === "nobody") return false;
	if (opens === "everyone") return true;
	return opens.every((permission) => covers(permissions, permission));
}

/**
 * The first page a visit can open, and `null` when the permissions open none by themselves, as
 * with one that only lists the feeds beside a page.
 */
export function visitLanding(permissions: readonly Permission[]): string | null {
	let hrefs = LANDINGS.map((route) => route.href());
	return hrefs.find((href) => visitReaches(permissions, "GET", href)) ?? null;
}
