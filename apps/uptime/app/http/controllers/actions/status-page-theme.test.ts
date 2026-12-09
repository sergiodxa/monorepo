/**
 * Tests for the theme editor's actions: a save stores the compiled theme and reopens the
 * file it posted from, a refused save draws the editor again with each problem beside its
 * file, a Delete button drops its partial, and preview and check read the unsaved theme.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";
import type { Route } from "remix/routes";

import { createEnv, createKVNamespace } from "@sdxc/cloudflare-mocks";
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
import { describe, expect, test, vi } from "vitest";

import type { SelectMembership, SelectTeam } from "~/database/schema";

import i18n from "~/app/http/middleware/i18n";
import models from "~/app/http/middleware/models";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { flowMonitors, memberships, monitors, statusPages, teams } from "~/database/schema";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import routes from "~/routes/web";

/**
 * `@sdxc/validate`'s `validate()` flattens `FormData`, but this app's schemas
 * (`remix/data-schema/form-data`'s `f.object()`) require the raw container — a
 * bug in the shared package. This mock forwards it unflattened until that's fixed.
 */
/** The KV a preview reads the page's cached summaries through; each fixture's team is fresh. */
vi.doMock("cloudflare:workers", () => ({ env: createEnv<Env>({ KV: createKVNamespace() }) }));

let { checkStatusPageTheme, previewStatusPageTheme, updateStatusPageTheme } =
	await import("./status-page-theme");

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
	action: RequestHandler<any> | { middleware?: readonly unknown[]; handler: RequestHandler<any> },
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
			...((typeof action === "function" ? [] : (action.middleware ?? [])) as Middleware[]),
		],
		handler: typeof action === "function" ? action : action.handler,
	});

	let request = new Request(new URL(route.href({ team: team.slug }), "https://uptime.test"), {
		method,
		headers: { "content-type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams(params).toString(),
	});

	return router.fetch(request);
}

describe("theme editor actions", () => {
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

	/** The editor's fields for the default theme, with the blank new-partial row it always posts. */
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

	/** The theme editor's address for `page`, opened on `file`. */
	function editorHref(team: SelectTeam, pageId: string, file: string) {
		return `${routes.app.team.statusPages.theme.href({ team: team.slug, statusPageId: pageId })}?file=${file}`;
	}

	test("stores the default theme with its compiled templates and reopens the layout", async () => {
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
		expect(response.headers.get("Location")).toBe(editorHref(team, page.id, "layout"));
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

	test("reopens the partial that was open when the theme was saved, by its current name", async () => {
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
				["layout", "{% render 'banner' %}"],
				["partial_name", "banner"],
				["partial_source", "<p>{{ page.title }}</p>"],
				["editor_file", "partial-0"],
			],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(editorHref(team, page.id, "banner"));
	});

	test("drops the partial whose Delete button saved the form", async () => {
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
				["layout", "{% render 'kept' %}"],
				["partial_name", "dropped"],
				["partial_source", "<p>gone</p>"],
				["partial_name", "kept"],
				["partial_source", "<p>kept</p>"],
				["delete_partial", "0"],
				["editor_file", "partial-0"],
			],
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(editorHref(team, page.id, "layout"));
		let saved = await db.findOne(statusPages, { where: { id: page.id } });
		expect(saved?.theme_source?.partials).toEqual({ kept: "<p>kept</p>" });
	});

	test("refuses a broken theme with each problem beside its file and keeps what was typed", async () => {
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
		expect(body).toContain("Line 3, column 1: The filter nonsense does not exist.");
		expect(body).toContain("Line 1, column 4:");
		expect(body).toContain('value="3:1"');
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

	test("previews the unsaved theme with the page's data and stores nothing", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.previewTheme,
			previewStatusPageTheme,
			"POST",
			[
				["status_page_id", page.id],
				["layout", '<h1 class="draft">{{ page.title }} draft</h1>'],
			],
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(await response.text()).toContain("Themed draft</h1>");
		let saved = await db.findOne(statusPages, { where: { id: page.id } });
		expect(saved?.theme_source).toBeNull();
	});

	test("previews a theme with problems as the list of what to fix", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.previewTheme,
			previewStatusPageTheme,
			"POST",
			[
				["status_page_id", page.id],
				["layout", "{{ page.title | nonsense }}"],
			],
		);

		let body = await response.text();
		expect(body).toContain("The preview can");
		expect(body).toContain("layout, line 1, column 1: The filter nonsense does not exist.");
	});

	test("checks the unsaved theme and answers its problems as JSON", async () => {
		let { db, team, membership } = await createFixture();
		let page = await createPage(db, team.id);

		let broken = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.checkTheme,
			checkStatusPageTheme as RequestHandler<any>,
			"POST",
			[
				["status_page_id", page.id],
				["layout", "{% render 'card' %}"],
				["partial_name", "card"],
				["partial_source", "{{ page.title | nonsense }}"],
			],
		);
		expect(await broken.json()).toEqual({
			problems: [
				{
					template: "card",
					message: "The filter nonsense does not exist.",
					line: 1,
					column: 1,
				},
			],
		});

		let fine = await send(
			db,
			team,
			membership,
			routes.actions.statusPage.checkTheme,
			checkStatusPageTheme as RequestHandler<any>,
			"POST",
			[["status_page_id", page.id], ...defaultThemeFields()],
		);
		expect(await fine.json()).toEqual({ problems: [] });
	});
});
