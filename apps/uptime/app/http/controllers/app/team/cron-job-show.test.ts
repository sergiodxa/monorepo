/**
 * Tests for the cron-job monitor detail page controller. It reads no binding,
 * so no `cloudflare:workers` mock is needed. Checks the ping URL's relative path,
 * since the origin is request-specific, and guards decisions an ordinary edit could
 * silently undo: the status badge living in the shell header, and the bare `POST
 * <url>` snippet staying replaced by an authenticated `curl` line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";

import { database } from "@sdxc/database-middleware";
import { generateUUID } from "@sdxc/uuid/v4";
import { renderToStream } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { teamAccess } from "~/app/http/middleware/access";
import i18n from "~/app/http/middleware/i18n";
import models from "~/app/http/middleware/models";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { cronJobMonitors, cronJobPings, memberships, teams } from "~/database/schema";
import routes from "~/routes/web";

let { handler } = (await import("./cron-job-show")).default as { handler: RequestHandler<any> };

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

/** Minimal request-scoped HTML renderer standing in for the app's `render()` middleware. */
function createHtmlRenderer(ctx: RequestContext) {
	return async function render(node: RemixNode, init?: ResponseInit): Promise<Response> {
		let stream = renderToStream(node, { frameSrc: ctx.request.url });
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
	router.map(routes.app.team.cronJobs.show, {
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
			routes.app.team.cronJobs.show.href({ team: team.slug, monitorId }),
			"https://uptime.test",
		),
	);

	return router.fetch(request);
}

describe("cronJobShow", () => {
	test("responds 404 for a cron-job monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(db, team, membership, generateUUID());
		expect(response.status).toBe(404);
	});

	/**
	 * The 90-day bar is the uptime history section, so "90 days ago" is the caption
	 * this page must carry.
	 */
	test("renders the monitor's detail page with its ping URL and empty ping history", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 0 * * *",
				timezone: "UTC",
				grace_period_seconds: 900,
				status: "new",
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toContain("Nightly Backup");
		expect(body).toContain(routes.api.cronJobPing.href({ cronJobId: monitor.id }));
		expect(body).toContain("No pings received yet");
		expect(body).toContain("90 days ago");
		expect(body).not.toContain("Failure");
	});

	test("shows the status badge in the shell header rather than as a stat card", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 0 * * *",
				timezone: "UTC",
				grace_period_seconds: 900,
				status: "missed",
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		let body = await response.text();

		expect(body).toContain("Missed");
		let headerEnd = body.indexOf("</header>", body.indexOf('data-slot="page-header"'));
		expect(body.indexOf("Missed")).toBeLessThan(headerEnd);
		expect(body.lastIndexOf("Missed")).toBeLessThan(headerEnd);
	});

	test("folds timezone and grace period into the schedule card as a worded duration", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 3 * * *",
				timezone: "UTC",
				grace_period_seconds: 900,
				status: "healthy",
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		let body = await response.text();

		expect(body).toContain("UTC · 15 minutes grace");
		expect(body).not.toContain("900s");
	});

	/**
	 * Every rendered snippet wraps its request in an authenticated `curl` command,
	 * leaving `<code>POST` unmatched.
	 */
	test("offers authenticated snippets and a route to a scoped API key, and no bare POST line", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 0 * * *",
				timezone: "UTC",
				grace_period_seconds: 900,
				status: "new",
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		let body = await response.text();

		expect(body).not.toContain("<code>POST");
		expect(body).toContain("curl -X POST");
		expect(body).toContain("Authorization: Bearer $UPTIME_API_KEY");
		expect(body).toContain("Copy command");
		expect(body).toContain("Copy crontab line");
		expect(body).toContain(routes.app.team.apiKeys.new.href({ team: team.slug }));
		expect(body).toContain("Create an API key");
		expect(body).toContain("<code>cron-jobs:ping</code>");
	});

	test("lists the monitor's recent pings", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 0 * * *",
				timezone: "UTC",
				grace_period_seconds: 300,
				status: "healthy",
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);
		await db.create(
			cronJobPings,
			{
				id: generateUUID(),
				cron_job_monitor_id: monitor.id,
				was_on_time: true,
				source_ip: "203.0.113.5",
				user_agent: null,
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toContain("203.0.113.5");
		expect(body).toContain("On Time");
	});

	test("words every instant as a distance from now, with the absolute time on hover", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			cronJobMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Nightly Backup",
				cron_expression: "0 0 * * *",
				timezone: "UTC",
				grace_period_seconds: 900,
				status: "healthy",
				last_ping_at: Date.now() - 2 * 60 * 1000,
				next_expected_at: Date.now() + 4 * 60 * 60 * 1000 + 30_000,
				enabled_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		let body = await response.text();

		let relative = new Intl.RelativeTimeFormat("en", { style: "narrow", numeric: "auto" });
		let twoMinutesAgo = relative.format(-2, "minute");
		expect(body).toContain(twoMinutesAgo);
		expect(body).toContain(relative.format(4, "hour"));
		expect(body).toMatch(new RegExp(`<time [^>]*title="[^"]+"[^>]*>${twoMinutesAgo}</time>`));
		expect(body).not.toMatch(/\d{1,2}\/\d{1,2}\/\d{4}, \d/);
	});
});
