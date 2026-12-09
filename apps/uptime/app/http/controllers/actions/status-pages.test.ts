/**
 * Tests for the status-page create/update/delete actions: a successful create/update
 * saves the page and curates its five attached monitor-type id lists, a taken slug is
 * rejected without mutating, an invalid submission renders its form again with the posted
 * values, and update/delete
 * 404 when the page doesn't belong to the acting team.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";
import type { Route } from "remix/routes";

import { database } from "@sdxc/database-middleware";
import { generateUUID } from "@sdxc/uuid/v4";
import { createRecordingCache } from "@sdxc/workers-cache";
import workersCache from "@sdxc/workers-cache/middleware";
import { renderToStream } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { formData } from "remix/middleware/form-data";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import type { SelectMembership, SelectTeam } from "~/database/schema";

import i18n from "~/app/http/middleware/i18n";
import models from "~/app/http/middleware/models";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import {
	flowMonitors,
	memberships,
	monitors,
	statusPageFlowMonitors,
	statusPageMonitors,
	statusPages,
	teams,
} from "~/database/schema";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import routes from "~/routes/web";

/**
 * `@sdxc/validate`'s `validate()` flattens `FormData`, but this app's schemas
 * (`remix/data-schema/form-data`'s `f.object()`) require the raw container — a
 * bug in the shared package. This mock forwards it unflattened until that's fixed.
 */
let { createStatusPage, deleteStatusPage, updateStatusPage, updateStatusPageTheme } =
	await import("./status-pages");

/** Creates an in-memory database seeded with one team, a membership, and a monitor. */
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
	let monitor = await db.create(
		monitors,
		{
			id: generateUUID(),
			team_id: team.id,
			author_id: "member-1",
			enabled_at: Date.now(),
			name: "Homepage",
			url: "https://example.com",
		},
		{ touch: true, returnRow: true },
	);

	let flowMonitor = await db.create(
		flowMonitors,
		{
			id: generateUUID(),
			team_id: team.id,
			name: "Sign in and check out",
			source: 'post "/session" { body: { password: "hunter2" } }',
			interval_seconds: 3600,
			next_due_at: null,
			is_enabled: true,
			last_checked_at: null,
			last_status: null,
		},
		{ touch: true, returnRow: true },
	);

	return { db, team, membership, monitor, flowMonitor };
}

/**
 * Middleware that seeds `ctx.team`/`ctx.membership`/`ctx.teams` and the signed-in viewer in
 * place of `requireUser`/`requireTeam`, so a refused submission can render its form again.
 */
function seedTeam(team: SelectTeam, membership: SelectMembership): Middleware {
	return (ctx, next) => {
		ctx.team = team;
		ctx.membership = membership;
		ctx.teams = [team];
		ctx.set(Auth, {
			ok: true,
			identity: { id: membership.subject_id, name: "Ada", email: "ada@acme.com", avatar: "" },
			method: "test",
		});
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

/** Sends a form request through a minimal router mapping a single action route. */
async function send(
	db: Database,
	team: SelectTeam,
	membership: SelectMembership,
	route: Route,
	handler: RequestHandler<any>,
	method: string,
	params: [string, string][],
): Promise<Response> {
	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			formData() as Middleware,
			workersCache({ cache: () => createRecordingCache() }),
		],
	});
	router.map(route, {
		middleware: [
			seedTeam(team, membership),
			i18n,
			testAssets(),
			renderWith(createHtmlRenderer) as Middleware,
		],
		handler,
	});

	let request = new Request(new URL(route.href({ team: team.slug }), "https://uptime.test"), {
		method,
		headers: { "content-type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams(params).toString(),
	});

	return router.fetch(request);
}

describe("createStatusPage", () => {
	test("creates a page, attaches its monitors, and redirects to the list", async () => {
		let { db, team, membership, monitor } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.create,
			createStatusPage as RequestHandler<any>,
			"POST",
			[
				["name", "Public status"],
				["slug", "public-status"],
				["title", "Acme Status"],
				["monitor_ids", monitor.id],
			],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.statusPages.index.href({ team: team.slug }),
		);

		let page = await db.findOne(statusPages, {
			where: { team_id: team.id, slug: "public-status" },
		});
		expect(page).not.toBeNull();

		let attached = await db.findMany(statusPageMonitors, { where: { status_page_id: page!.id } });
		expect(attached.map((row) => row.monitor_id)).toEqual([monitor.id]);
	});

	test("attaches the flow monitors the form submitted", async () => {
		let { db, team, membership, flowMonitor } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.create,
			createStatusPage as RequestHandler<any>,
			"POST",
			[
				["name", "Public status"],
				["slug", "flow-status"],
				["title", "Acme Status"],
				["flow_monitor_ids", flowMonitor.id],
			],
		);

		expect(response.status).toBe(303);

		let page = await db.findOne(statusPages, { where: { team_id: team.id, slug: "flow-status" } });
		let attached = await db.findMany(statusPageFlowMonitors, {
			where: { status_page_id: page!.id },
		});
		expect(attached.map((row) => row.flow_monitor_id)).toEqual([flowMonitor.id]);
	});

	test("rejects a slug already used by another status page without creating one", async () => {
		let { db, team, membership } = await createFixture();

		await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Existing",
				slug: "taken",
				title: "Existing",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.create,
			createStatusPage as RequestHandler<any>,
			"POST",
			[
				["name", "New page"],
				["slug", "taken"],
				["title", "New"],
			],
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain('value="New page"');
		expect(body).toContain("Another status page already uses this slug.");

		let matching = await db.findMany(statusPages, { where: { team_id: team.id, slug: "taken" } });
		expect(matching).toHaveLength(1);
	});

	test("renders the form again with the posted values when the slug is invalid", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.create,
			createStatusPage as RequestHandler<any>,
			"POST",
			[
				["name", "New page"],
				["slug", "Not A Slug"],
				["title", "New"],
				["description", "Our services"],
			],
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain('value="Not A Slug"');
		expect(body).toContain("Our services");
		expect(body).toContain("Use up to 63 lowercase letters, numbers and hyphens");

		let matching = await db.findMany(statusPages, { where: { team_id: team.id } });
		expect(matching).toHaveLength(0);
	});
});

describe("updateStatusPage", () => {
	test("updates the page's fields, re-curates monitors, and redirects to the list", async () => {
		let { db, team, membership, monitor } = await createFixture();
		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Original",
				slug: "original",
				title: "Original",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.update,
			updateStatusPage as RequestHandler<any>,
			"POST",
			[
				["status_page_id", page.id],
				["name", "Renamed"],
				["slug", "original"],
				["title", "Renamed"],
				["monitor_ids", monitor.id],
			],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.statusPages.index.href({ team: team.slug }),
		);

		let updated = await db.findOne(statusPages, { where: { id: page.id } });
		expect(updated?.name).toBe("Renamed");

		let attached = await db.findMany(statusPageMonitors, { where: { status_page_id: page.id } });
		expect(attached.map((row) => row.monitor_id)).toEqual([monitor.id]);
	});

	/** Curation replaces the full set, so an unchecked flow is an omitted field, not a flag. */
	test("re-curates flow monitors, dropping the ones the form no longer submits", async () => {
		let { db, team, membership, flowMonitor } = await createFixture();
		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Original",
				slug: "flow-original",
				title: "Original",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);

		let fields: [string, string][] = [
			["status_page_id", page.id],
			["name", "Original"],
			["slug", "flow-original"],
			["title", "Original"],
		];

		await send(
			db,
			team,
			membership,
			routes.actions.statusPage.update,
			updateStatusPage as RequestHandler<any>,
			"POST",
			[...fields, ["flow_monitor_ids", flowMonitor.id]],
		);

		expect(
			await db.findMany(statusPageFlowMonitors, { where: { status_page_id: page.id } }),
		).toHaveLength(1);

		await send(
			db,
			team,
			membership,
			routes.actions.statusPage.update,
			updateStatusPage as RequestHandler<any>,
			"POST",
			fields,
		);

		expect(
			await db.findMany(statusPageFlowMonitors, { where: { status_page_id: page.id } }),
		).toEqual([]);
	});

	test("responds 404 for a page that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.update,
			updateStatusPage as RequestHandler<any>,
			"POST",
			[
				["status_page_id", generateUUID()],
				["name", "Renamed"],
				["slug", "renamed"],
				["title", "Renamed"],
			],
		);

		expect(response.status).toBe(404);
	});

	test("rejects a slug already used by a different status page without mutating", async () => {
		let { db, team, membership } = await createFixture();
		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Page A",
				slug: "page-a",
				title: "Page A",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);
		await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Page B",
				slug: "page-b",
				title: "Page B",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.update,
			updateStatusPage as RequestHandler<any>,
			"POST",
			[
				["status_page_id", page.id],
				["name", "Page A"],
				["slug", "page-b"],
				["title", "Page A"],
			],
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain('value="page-b"');
		expect(body).toContain("Another status page already uses this slug.");

		let unchanged = await db.findOne(statusPages, { where: { id: page.id } });
		expect(unchanged?.slug).toBe("page-a");
	});
});

describe("deleteStatusPage", () => {
	test("deletes the page and its monitor attachments, then redirects to the list", async () => {
		let { db, team, membership, monitor } = await createFixture();
		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "To delete",
				slug: "to-delete",
				title: "To delete",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);
		await db.create(statusPageMonitors, {
			status_page_id: page.id,
			monitor_id: monitor.id,
			order: 0,
		});

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.delete,
			deleteStatusPage as RequestHandler<any>,
			"DELETE",
			[["status_page_id", page.id]],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.statusPages.index.href({ team: team.slug }),
		);

		expect(await db.findOne(statusPages, { where: { id: page.id } })).toBeNull();
		let attached = await db.findMany(statusPageMonitors, { where: { status_page_id: page.id } });
		expect(attached).toHaveLength(0);
	});

	test("responds 404 for a page that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.delete,
			deleteStatusPage as RequestHandler<any>,
			"DELETE",
			[["status_page_id", generateUUID()]],
		);

		expect(response.status).toBe(404);
	});

	test("redirects back without deleting anything when status_page_id is missing", async () => {
		let { db, team, membership } = await createFixture();
		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Untouched",
				slug: "untouched",
				title: "Untouched",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.delete,
			deleteStatusPage as RequestHandler<any>,
			"DELETE",
			[],
		);

		expect(response.status).toBe(303);

		let found = await db.findOne(statusPages, { where: { id: page.id } });
		expect(found).not.toBeNull();
	});
});

describe("updateStatusPageTheme", () => {
	/** A page of the fixture's team with no theme saved. */
	async function createPage(db: Database, teamId: string) {
		return await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: teamId,
				name: "Themed",
				slug: `themed-${generateUUID()}`,
				title: "Themed",
				description: null,
				logo_url: null,
				custom_domain: null,
			},
			{ touch: true, returnRow: true },
		);
	}

	/** The editor's fields for the default theme, with the blank row the editor always adds. */
	function defaultThemeFields(): [string, string][] {
		return [
			["layout", DEFAULT_THEME_SOURCE.layout],
			...Object.entries(DEFAULT_THEME_SOURCE.partials).flatMap(
				([name, source]): [string, string][] => [
					["partial_name", name],
					["partial_source", source],
				],
			),
			["partial_name", ""],
			["partial_source", ""],
		];
	}

	test("stores the default theme with its compiled templates and turns it on", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.updateTheme,
			updateStatusPageTheme as RequestHandler<any>,
			"POST",
			[["status_page_id", page.id], ["theme_enabled", "true"], ...defaultThemeFields()],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.statusPages.edit.href({ team: team.slug, statusPageId: page.id }),
		);
		let saved = await db.findOne(statusPages, { where: { id: page.id } });
		expect(saved?.theme_enabled).toBeTruthy();
		expect(saved?.theme_source).toEqual(DEFAULT_THEME_SOURCE);
		expect(saved?.theme_templates?.layout.type).toBe("template");
		expect(Object.keys(saved?.theme_templates?.partials ?? {}).sort()).toEqual([
			"cron-job",
			"maintenance-window",
			"service",
		]);
	});

	test("refuses a broken theme with each problem's position and keeps what was typed", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.updateTheme,
			updateStatusPageTheme as RequestHandler<any>,
			"POST",
			[
				["status_page_id", page.id],
				["theme_enabled", "true"],
				["layout", "<h1>Status</h1>\n{% render 'card' %}\n{{ page.title | nonsense }}"],
				["partial_name", "card"],
				["partial_source", "<p>{% if page.title %}open</p>"],
			],
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain("The theme was not saved.");
		expect(body).toContain("layout, line 3, column 1: The filter nonsense does not exist.");
		expect(body).toContain("card, line 1, column 4:");
		expect(body).toContain("{% render 'card' %}");

		let saved = await db.findOne(statusPages, { where: { id: page.id } });
		expect(saved?.theme_source).toBeNull();
		expect(saved?.theme_enabled).toBeFalsy();
	});

	test("refuses a partial with a source and no name", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.updateTheme,
			updateStatusPageTheme as RequestHandler<any>,
			"POST",
			[
				["status_page_id", page.id],
				["layout", "<p>ok</p>"],
				["partial_name", ""],
				["partial_source", "<p>orphan</p>"],
			],
		);

		expect(response.status).toBe(422);
		expect(await response.text()).toContain("A partial has a source but no name.");
	});

	test("responds 404 for another team's page and stores nothing", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, generateUUID());

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.updateTheme,
			updateStatusPageTheme as RequestHandler<any>,
			"POST",
			[["status_page_id", page.id], ...defaultThemeFields()],
		);

		expect(response.status).toBe(404);
		let saved = await db.findOne(statusPages, { where: { id: page.id } });
		expect(saved?.theme_source).toBeNull();
	});
});
