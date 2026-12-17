/**
 * The map of what a support visit reaches: every route of the app has an answer in it, the
 * parts that belong to the reader alone are closed to every permission there is, and each
 * permission opens its own part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Route } from "remix/routes";

import { describe, expect, test } from "vitest";

import type { Permission } from "~/app/policies/permissions";

import { PERMISSION_NAMES } from "~/app/policies/permissions";
import { ROUTE_REACH, routesIn, visitLanding, visitReaches } from "~/app/services/support/reach";
import routes from "~/routes/web";

/** Every param a route reads, so each one builds an address. */
const PARAMS = {
	feed: "record-1",
	item: "record-1",
	folder: "record-1",
	tag: "record-1",
	feedId: "record-1",
	folderId: "record-1",
	itemId: "record-1",
	tagId: "record-1",
	ruleId: "record-1",
	searchId: "record-1",
	tokenId: "record-1",
	deviceId: "record-1",
	plan: "plus",
	slug: "agents",
	token: "token-1",
	signature: "signature",
	source: "source",
};

const ALL = [...routesIn(routes)];

/** A route as a person reads it, for a test's list of refusals. */
function nameOf(route: Route): string {
	return `${route.method} ${route.pattern.toString()}`;
}

/** Whether a visit holding `permissions` may make the route's own request. */
function reaches(permissions: readonly Permission[], route: Route): boolean {
	return visitReaches(permissions, route.method, route.href(PARAMS));
}

describe("the map of a support visit", () => {
	test("says what opens every route of the app", () => {
		expect(ALL.filter((route) => !ROUTE_REACH.has(route)).map(nameOf)).toEqual([]);
	});

	/** An address can match two patterns, so the map has to pick the one the router picks. */
	test("answers each address from its own route's line", () => {
		let wrong = ALL.filter((route) => {
			let opens = ROUTE_REACH.get(route);
			let expected = opens !== "nobody";
			return reaches(PERMISSION_NAMES, route) !== expected;
		});

		expect(wrong.map(nameOf)).toEqual([]);
	});

	/** The whole list of what no permission opens. A route joins it or leaves it on purpose. */
	test("keeps what belongs to the reader alone closed to every permission", () => {
		expect(ALL.filter((route) => !reaches(PERMISSION_NAMES, route)).map(nameOf)).toEqual(
			[
				routes.feeds.export,
				routes.feeds.import,
				routes.items.open,
				routes.settings,
				routes.appearance,
				routes.dataExport,
				routes.mcp.index,
				routes.mcp.action,
				...routesIn(routes.tokens),
				...routesIn(routes.notifications),
				...routesIn(routes.billing),
				...routesIn(routes.webhooks),
				routes.securityEvents,
				...routesIn(routes.unsubscribe),
				...routesIn(routes.websub),
				routes.docs.feedback,
				...routesIn(routes.support),
				...routesIn(routes.devLogin),
			].map(nameOf),
		);
	});

	test.each([
		["posts:read", routes.reading.index, routes.items.save],
		["posts:read", routes.saved, routes.feed],
		["posts:write", routes.items.read, routes.feeds.refresh],
		["posts:write", routes.post, routes.folders.create],
		["feeds:read", routes.sidebar.feeds, routes.reading.index],
		["feeds:write", routes.feeds.pin, routes.feeds.unfollow],
		["feeds:delete", routes.feeds.unfollow, routes.feeds.refresh],
		["filters:read", routes.rules.index, routes.rules.action],
		["filters:write", routes.rule.delete, routes.rule.apply],
	] as const)("with %s opens its own part alone", (permission, opened, closed) => {
		expect(reaches([permission], opened)).toBe(true);
		expect(reaches([permission], closed)).toBe(false);
	});

	test("asks for both permissions where a page shows both", () => {
		expect(reaches(["posts:read"], routes.feed)).toBe(false);
		expect(reaches(["feeds:read"], routes.feed)).toBe(false);
		expect(reaches(["posts:read", "feeds:read"], routes.feed)).toBe(true);
		expect(reaches(["posts:write", "filters:write"], routes.rule.apply)).toBe(true);
	});

	test("refuses an address and a method no route has", () => {
		expect(visitReaches(PERMISSION_NAMES, "GET", "/nothing/here")).toBe(false);
		expect(visitReaches(PERMISSION_NAMES, "PUT", routes.reading.index.href())).toBe(false);
	});

	test("lands on the first page the permissions open", () => {
		expect(visitLanding(["posts:read", "filters:read"])).toBe(routes.reading.index.href());
		expect(visitLanding(["filters:write"])).toBe(routes.rules.index.href());
		expect(visitLanding(["feeds:write"])).toBeNull();
		expect(visitLanding([])).toBeNull();
	});
});
