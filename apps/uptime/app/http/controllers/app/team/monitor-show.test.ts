/**
 * Tests for the HTTP monitor detail page controller. `cloudflare:workers` is mocked
 * because `~/app/initializers/queue` reads `env` at module load, and `ctx.team`/
 * `ctx.membership`/`ctx.teams`/auth state are seeded by a fake middleware standing in
 * for `requireUser`/`requireTeam`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";

import { createEnv } from "@sdxc/cloudflare-mocks";
import { database } from "@sdxc/database-middleware";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { renderToStream } from "remix/component/server";
import { createCookie } from "remix/cookie";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { renderWith } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { createRouter } from "remix/router";
import { Session } from "remix/session";
import { createMemorySessionStorage } from "remix/session-storage/memory";
import { describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { BillingProblem } from "~/app/services/billing-problem";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { teamAccess } from "~/app/http/middleware/access";
import i18n from "~/app/http/middleware/i18n";
import { flashFirstMonitor } from "~/app/services/first-monitor";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { memberships, teams } from "~/database/schema";
import routes from "~/routes/web";

vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({ CLOUDFLARE_ACCOUNT_ID: "acct-1", CLOUDFLARE_ANALYTICS_TOKEN: "token-1" }),
}));

let { bindModels } = await import("~/app/test/models");
let { default: models } = await import("~/app/http/middleware/models");
let { handler } = (await import("./monitor-show")).default as { handler: RequestHandler<any> };

/** Creates an in-memory database seeded with one team and a member's membership. */
async function createFixture() {
	let { db } = createTestDatabase();

	let team = await db.create(
		teams,
		{ id: generateUUID(), owner_id: "owner-1", name: "Acme", slug: "acme", logo: null },
		{ touch: true, returnRow: true },
	);
	let membership = await db.create(
		memberships,
		{ id: generateUUID(), subject_id: "member-1", team_id: team.id, role: "member" },
		{ touch: true, returnRow: true },
	);

	return { db, team, membership };
}

/** Middleware that seeds `ctx.team`/`ctx.membership`/`ctx.teams`/auth state, standing in for the real chain. */
function seedTeam(team: SelectTeam, membership: SelectMembership): Middleware {
	let viewer: Viewer = {
		id: membership.subject_id,
		name: "Test Viewer",
		email: "viewer@example.com",
		avatar: "",
	};

	return (ctx, next) => {
		ctx.team = team;
		ctx.membership = membership;
		ctx.teams = [team];
		ctx.set(Auth, { ok: true, identity: viewer, method: "test" });
		return next();
	};
}

/** Minimal request-scoped HTML renderer standing in for the app's `render()` middleware. Frame resolution isn't exercised by a single-request page test, so `resolveFrame` is a no-op. */
function createHtmlRenderer(ctx: RequestContext) {
	return async function render(node: RemixNode, init?: ResponseInit): Promise<Response> {
		let stream = renderToStream(node, {
			frameSrc: ctx.request.url,
			resolveFrame: async () => "",
		});
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(stream, { ...init, headers });
	};
}

/** Sends a GET request through a minimal router mapping a single page route. */
async function send(
	db: Database,
	team: SelectTeam,
	membership: SelectMembership,
	monitorId: string,
): Promise<Response> {
	let router = createRouter({ middleware: [asyncContext(), database(db), models()] });
	router.map(routes.app.team.monitors.show, {
		middleware: [
			seedTeam(team, membership),
			teamAccess,
			i18n,
			testAssets(),
			renderWith(createHtmlRenderer) as Middleware,
		],
		handler,
	});

	let request = new Request(
		new URL(
			routes.app.team.monitors.show.href({ team: team.slug, monitorId }),
			"https://uptime.test",
		),
	);

	return router.fetch(request);
}

describe("monitorShow", () => {
	test("renders the monitor's configuration and SSL status", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Homepage",
				url: "https://example.com",
			}),
		);

		let response = await send(db, team, membership, monitor.id);
		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toContain("Homepage");
		expect(body).toContain("SSL Certificate");
		expect(body).toContain("Not Configured");
		expect(body).toContain("Edit Monitor");
	});

	test("words the certificate's last check as a distance from now, with the absolute time on hover", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Homepage",
				url: "https://example.com",
				ssl_monitoring_enabled: true,
				ssl_last_checked_at: Date.now() - 3 * 60 * 60 * 1000,
			}),
		);

		let response = await send(db, team, membership, monitor.id);
		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toMatch(/<time[^>]*title="[^"]+"[^>]*>3h ago<\/time>/);
	});

	test("404s for a monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(db, team, membership, generateUUID());
		expect(response.status).toBe(404);
	});
});

describe("monitorShow first check", () => {
	/** Creates one HTTP monitor on the fixture's team. */
	async function createMonitor(db: Database, team: SelectTeam, membership: SelectMembership) {
		return unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Homepage",
				url: "https://example.com",
			}),
		);
	}

	/**
	 * One visitor's browser right after creating `createdId` as the team's first monitor: each
	 * visit carries the same session cookie, and answers whether the page asked to celebrate.
	 */
	async function visitorWhoCreated(
		db: Database,
		team: SelectTeam,
		membership: SelectMembership,
		createdId: string,
		billingProblem: BillingProblem | null = null,
	) {
		let router = createRouter({
			middleware: [
				asyncContext(),
				database(db),
				models(),
				session(
					createCookie("uptime:session", { path: "/", secrets: ["test-secret"] }),
					createMemorySessionStorage(),
				),
			],
		});
		router.post("/created", (ctx) => {
			flashFirstMonitor(ctx.get(Session), {
				monitorId: createdId,
				queued: true,
				monitorCount: 1,
			});
			return new Response(null, { status: 204 });
		});
		router.map(routes.app.team.monitors.show, {
			middleware: [
				seedTeam(team, membership),
				(ctx, next) => {
					ctx.shell = {
						attention: { http: 0, dns: 0, tcp: 0, cron: 0, flow: 0 } as never,
						billingProblem,
						isOwner: false,
						accountUrl: null,
					};
					return next();
				},
				teamAccess,
				i18n,
				testAssets(),
				renderWith(createHtmlRenderer) as Middleware,
			],
			handler,
		});

		let created = await router.fetch(
			new Request("https://uptime.test/created", { method: "POST" }),
		);
		let cookie = created.headers
			.getSetCookie()
			.map((value) => value.split(";")[0])
			.join("; ");

		return async (monitorId: string) => {
			let href = routes.app.team.monitors.show.href({ team: team.slug, monitorId });
			let response = await router.fetch(
				new Request(new URL(href, "https://uptime.test"), { headers: { Cookie: cookie } }),
			);
			let [, celebrate] = /"celebrate":(true|false)/.exec(await response.text()) ?? [];
			return { celebrate, cacheControl: response.headers.get("cache-control") };
		};
	}

	test("celebrates on the visit after creating it, and not on a reload", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await createMonitor(db, team, membership);
		let visit = await visitorWhoCreated(db, team, membership, monitor.id);

		expect((await visit(monitor.id)).celebrate).toBe("true");
		expect((await visit(monitor.id)).celebrate).toBe("false");
	});

	test("leaves another monitor's page alone", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await createMonitor(db, team, membership);
		let other = await createMonitor(db, team, membership);
		let visit = await visitorWhoCreated(db, team, membership, monitor.id);

		expect((await visit(other.id)).celebrate).toBe("false");
	});

	test("does nothing while the billing banner says monitoring is paused", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await createMonitor(db, team, membership);
		let visit = await visitorWhoCreated(db, team, membership, monitor.id, "unsubscribed");

		expect((await visit(monitor.id)).celebrate).toBe("false");
	});
});
