/**
 * What a support visit reaches, asked of every page and form of the signed-in app through the
 * real router: a visit with no permission opens none of them, one with every permission still
 * stops at what belongs to the person alone, and each permission opens its own part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Route } from "remix/routes";

import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:workers";
import { createCookie } from "remix/cookie";
import { session } from "remix/middleware/session";
import { createMemorySessionStorage } from "remix/session-storage/memory";
import { describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { Permission } from "~/app/policies/permissions";

import { PERMISSION_NAMES } from "~/app/policies/permissions";
import { routesIn, visitLanding, visitReaches } from "~/app/services/support/reach";
import { createTestDatabase } from "~/app/test/db";
import { memberships, teams } from "~/database/schema";
import routes from "~/routes/web";

/** Who the next request is signed in as, read by the auth module this file installs. */
let viewer: Viewer | null = null;

let { db } = createTestDatabase();

vi.doMock("~/app/http/middleware/auth", () => {
	let passThrough = (_ctx: unknown, next: () => Promise<Response>) => next();
	return {
		auth: passThrough,
		default: passThrough,
		getViewer: () => viewer,
		isAuthenticated: () => viewer !== null,
	};
});
vi.doMock("~/app/services/viewer", () => ({ getViewer: () => viewer }));
vi.doMock("~/app/http/middleware/session", () => ({
	createSessionMiddleware: () =>
		session(createCookie("uptime-test", { secrets: ["test"] }), createMemorySessionStorage()),
}));
vi.doMock("~/app/initializers/database", () => ({ openDatabase: () => db }));
vi.doMock("cloudflare:sockets", () => ({
	connect: () => {
		throw new Error("A refused action opened a socket");
	},
}));

let { createWebRouter } = await import("~/app/initializers/router");
let router = createWebRouter({ kv: env.KV, cookieSecret: "test", secure: false });

/** The person being visited owns their team, so only the visit's permissions hold it back. */
const OWNER = "owner-1";

let team = await db.create(
	teams,
	{ id: generateUUID(), owner_id: OWNER, name: "Acme", slug: "acme", logo: null },
	{ touch: true, returnRow: true },
);
await db.create(
	memberships,
	{ id: generateUUID(), subject_id: OWNER, team_id: team.id, role: "admin" },
	{ touch: true },
);

/** Every request only a signed-in person can make. */
const SIGNED_IN: Route[] = [
	...routesIn(routes.app),
	...routesIn(routes.actions),
	...routesIn(routes.teamAdminActions),
	...routesIn(routes.accountActions),
	routes.invite,
];

/** Every param a signed-in route reads, so each one builds an address. */
const PARAMS = {
	team: team.slug,
	monitorId: "record-1",
	alertId: "record-1",
	windowId: "record-1",
	statusPageId: "record-1",
	resultId: "record-1",
	inviteId: "record-1",
	type: "http",
	resource: "alerts",
	report: "uptime-summary",
};

/** A route as a person reads it, for a test's title and its list of refusals. */
function nameOf(route: Route): string {
	return `${route.method} ${route.pattern.toString()}`;
}

/** Signs the next request in as a visitor of the team's owner. */
function visitWith(permissions: Permission[]): void {
	viewer = {
		id: OWNER,
		name: "Ada",
		email: "ada@example.com",
		avatar: "",
		visit: {
			id: "visit-1",
			actor: { id: "staff-1", name: "Grace" },
			permissions,
			endsAt: new Date(Date.now() + 60_000),
		},
	};
}

/** Sends the route's own method, from the app's origin so cross-origin protection passes it. */
async function send(route: Route): Promise<Response> {
	let url = new URL(route.href(PARAMS), "https://uptime.test");
	let method = route.method;
	return router.fetch(
		new Request(url, {
			method,
			headers: { Origin: url.origin },
			body: method === "GET" ? undefined : new FormData(),
		}),
	);
}

describe("a support visit", () => {
	test.each(SIGNED_IN.map((route) => [nameOf(route), route] as const))(
		"with no permission is refused %s",
		async (_, route) => {
			visitWith([]);

			let response = await send(route);

			expect(response.status).toBe(403);
			expect(await response.text()).toContain("Not part of this visit");
		},
	);

	/**
	 * The whole list of what no permission opens. A new page or form joins it until it is given
	 * an ability on purpose.
	 */
	test("with every permission is still refused what belongs to the person alone", () => {
		let refused = SIGNED_IN.filter(
			(route) => !visitReaches(PERMISSION_NAMES, route.method, route.href(PARAMS)),
		);

		expect(refused.map(nameOf)).toEqual(
			[
				routes.app.team.settings,
				routes.app.team.account,
				...routesIn(routes.app.team.apiKeys),
				routes.app.team.checkout,
				routes.app.team.subscriptionStatus,
				...routesIn(routes.teamAdminActions),
				...routesIn(routes.accountActions),
				routes.invite,
			].map(nameOf),
		);
	});

	test.each([
		["monitors:read", routes.app.team.monitors.show, routes.app.team.monitors.edit],
		["monitors:write", routes.actions.monitor.dns.update, routes.actions.monitor.dns.delete],
		["monitors:delete", routes.actions.cronJob.delete, routes.actions.cronJob.update],
		["checks:run", routes.actions.monitor.http.play, routes.actions.monitor.http.update],
		["alerts:read", routes.app.team.alerts.index, routes.actions.alert.update],
		["alerts:write", routes.actions.alert.delete, routes.app.team.monitors.index],
		["maintenance:write", routes.actions.maintenanceWindow.end, routes.actions.alert.create],
		["status-pages:read", routes.app.team.statusPages.index, routes.app.team.statusPages.theme],
		["status-pages:write", routes.actions.statusPage.updateTheme, routes.actions.alert.create],
	] as const)("with %s opens its own part alone", (permission, opened, closed) => {
		function reaches(route: Route): boolean {
			return visitReaches([permission], route.method, route.href(PARAMS));
		}

		expect(reaches(opened)).toBe(true);
		expect(reaches(closed)).toBe(false);
	});

	test("lands on the first page its permissions open", async () => {
		expect(visitLanding(["monitors:read", "alerts:read"], "acme")).toBe("/app/acme/dashboard");
		expect(visitLanding(["alerts:read"], "acme")).toBe("/app/acme/alerts");
		expect(visitLanding(["team:read"], "acme")).toBeNull();

		visitWith(["alerts:read"]);
		let response = await send(routes.app.index);
		expect(response.headers.get("Location")).toBe("/app/acme/alerts");
	});

	test("shows who is acting as whom on every page, and only the links it can open", async () => {
		visitWith(["alerts:read"]);
		let html = await (await send(routes.app.team.alerts.index)).text();

		expect(html).toContain("Grace from support is using Uptime as ada@example.com.");
		expect(html).toContain(routes.app.team.alerts.index.href({ team: team.slug }));
		expect(html).not.toContain(
			`href="${routes.app.team.monitors.index.href({ team: team.slug })}"`,
		);
		expect(html).not.toContain(`href="${routes.app.team.account.href({ team: team.slug })}"`);
		expect(html).not.toContain(
			`href="${routes.app.team.statusPages.new.href({ team: team.slug })}"`,
		);
	});

	test("leaves out the sections of a page it cannot open", async () => {
		visitWith(["monitors:read"]);
		let url = new URL(
			routes.app.team.dashboard.quickPing.href({ team: team.slug }),
			"https://uptime.test",
		);
		let response = await router.fetch(new Request(url, { headers: { "X-Remix-Frame": "true" } }));

		expect(response.status).toBe(200);
		expect(await response.text()).toBe("");
	});

	test("leaves the person's own pages without the strip", async () => {
		viewer = { id: OWNER, name: "Ada", email: "ada@example.com", avatar: "" };
		let response = await send(routes.app.team.alerts.index);

		expect(response.status).toBe(200);
		expect(await response.text()).not.toContain("from support");
	});
});
