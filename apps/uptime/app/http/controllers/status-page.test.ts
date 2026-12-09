/**
 * Tests for the public status page controller. `cloudflare:workers` is mocked
 * before the dynamic import because the import chain touches bindings at
 * module scope. The route is public, so the fixture seeds only
 * `ctx.locale`/`ctx.intl`. The last two cases assert the response's cache
 * policy rather than its markup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";

import {
	createAnalyticsEngine,
	createEnv,
	createKVNamespace,
	createQueue,
} from "@sdxc/cloudflare-mocks";
import { database } from "@sdxc/database-middleware";
import { createTranslator } from "@sdxc/i18n";
import { Liquid } from "@sdxc/liquid";
import { log } from "@sdxc/logger/middleware";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { renderToStream } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { SEO } from "~/app/initializers/seo";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import {
	dnsMonitorRecords,
	dnsMonitors,
	flowMonitors,
	monitors,
	statusPageDnsMonitors,
	statusPageFlowMonitors,
	statusPageMonitors,
	statusPages,
	teams,
} from "~/database/schema";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/**
 * The bindings the page's import chain reaches for. They live at module scope because the
 * controller captures `env` on import; the dashboard cache key carries the team id and every
 * fixture creates a fresh team, so no test can read another's cached summaries.
 */
let kv = createKVNamespace();
let pingResults = createAnalyticsEngine();
let queue = createQueue();

vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({
		CLOUDFLARE_ACCOUNT_ID: "acct-1",
		CLOUDFLARE_ANALYTICS_TOKEN: "token-1",
		KV: kv,
		PING_RESULTS: pingResults,
		QUEUE: queue,
	}),
}));

let { default: models } = await import("~/app/http/middleware/models");
let { bindModels } = await import("~/app/test/models");
let { default: publicStatusPageModule } = await import("./status-page");
let { compileTheme } = await import("~/app/services/status-page-theme");
let { themeComponents } = await import("~/resources/views/status-pages/theme-components");

/** The Analytics Engine SQL API endpoint the page's summaries are queried through. */
let SQL_URL = "https://api.cloudflare.com/client/v4/accounts/acct-1/analytics_engine/sql";

/** MSW server standing in for the Analytics Engine SQL API. */
let server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Answers every SQL query with `rows`, the shape `getTeamHttpSummaries` reads. */
function serveSummaries(rows: unknown[]) {
	server.use(http.post(SQL_URL, () => HttpResponse.json({ data: rows })));
}

/**
 * Matches `app/initializers/router.tsx`'s `renderWith(createHtmlRenderer)` wiring; a
 * single-request page test only needs `resolveFrame` to return an empty
 * string.
 */
function createHtmlRenderer(ctx: RequestContext) {
	return async function render(node: RemixNode, init?: ResponseInit) {
		let stream = renderToStream(node, {
			frameSrc: ctx.request.url,
			resolveFrame: async () => "",
		});
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(stream, { ...init, headers });
	};
}

let { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})();

/** Middleware for the public status page route: seeds `ctx.locale` and `ctx.intl`. */
function seedLocale(): Middleware {
	return (ctx, next) => {
		ctx.locale = "en";
		ctx.intl = intl;
		return next();
	};
}

/** Creates an in-memory database seeded with one team. */
async function createFixture() {
	let { db } = createTestDatabase();

	let team = await db.create(
		teams,
		{ id: generateUUID(), owner_id: "owner-1", name: "Acme", slug: "acme", logo: null },
		{ touch: true, returnRow: true },
	);

	return { db, team };
}

/** Sends a GET request through a minimal router mapping the public status page route. */
async function get(db: Database, slug: string, headers?: HeadersInit): Promise<Response> {
	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			log() as Middleware,
			testAssets(),
			renderWith(createHtmlRenderer) as Middleware,
		],
	});
	router.map(routes.statusPage, {
		middleware: [seedLocale()],
		handler: publicStatusPageModule as RequestHandler<any>,
	});

	let request = new Request(new URL(routes.statusPage.href({ slug }), "https://uptime.test"), {
		headers,
	});

	return router.fetch(request);
}

/** Creates a public status page with no monitors attached, for the cache-header cases. */
async function createPublicPage(db: Database, teamId: string, slug: string) {
	return await db.create(
		statusPages,
		{
			id: generateUUID(),
			team_id: teamId,
			name: "Acme Status",
			slug,
			title: "Acme Status",
			description: null,
			logo_url: null,
			custom_domain: null,
			is_public: true,
			show_overall_status: true,
		},
		{ touch: true, returnRow: true },
	);
}

/** Seeds a flow monitor whose source carries the credentials its requests sign in with. */
async function createFlowMonitor(
	db: Database,
	teamId: string,
	name: string,
	lastStatus: "up" | "down" | "error",
) {
	return await db.create(
		flowMonitors,
		{
			id: generateUUID(),
			team_id: teamId,
			name,
			source: 'post "/session" { body: { password: "hunter2-secret" } }',
			interval_seconds: 3600,
			next_due_at: null,
			is_enabled: true,
			last_checked_at: Date.now(),
			last_status: lastStatus,
		},
		{ touch: true, returnRow: true },
	);
}

describe("GET /status/:slug", () => {
	test("responds 404 for an unknown slug", async () => {
		let { db } = await createFixture();

		let response = await get(db, "does-not-exist");

		expect(response.status).toBe(404);
	});

	test("responds 404 for a private status page", async () => {
		let { db, team } = await createFixture();

		await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Private Status",
				slug: "private-status",
				title: "Private Status",
				description: null,
				logo_url: null,
				custom_domain: null,
				is_public: false,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		let response = await get(db, "private-status");

		expect(response.status).toBe(404);
	});

	test("renders a public status page with its monitor and overall status", async () => {
		let { db, team } = await createFixture();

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

		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Acme Status",
				slug: "acme-status",
				title: "Acme Status",
				description: null,
				logo_url: null,
				custom_domain: null,
				is_public: true,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		await db.create(statusPageMonitors, {
			status_page_id: page.id,
			monitor_id: monitor.id,
			display_name: null,
			order: 0,
		});

		serveSummaries([
			{
				monitorId: monitor.id,
				totalChecks: 10,
				upChecks: 10,
				degradedChecks: 0,
				downChecks: 0,
				maxResponseTimeMs: 120,
			},
		]);

		let response = await get(db, page.slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain(monitor.name);
		expect(body).toMatch(
			/<meta property="og:image" content="https:\/\/uptime\.sergiodxa\.com\/status\/acme-status\.png\?v=[0-9a-z]+"/,
		);
		expect(body).toContain('<meta property="og:image:width" content="1200"');
		expect(body).toContain("Operational");
		expect(body).toContain("All Systems Operational");
		expect(body).toContain('"@type":"WebPage"');
		expect(body).toContain("h-entry");
		expect(body).toContain("dt-updated");
		expect(body).not.toContain('rel="me"');
	});

	/**
	 * The public page publishes only the operator-chosen label — the monitor's
	 * internal name stays private to the team.
	 */
	test("publishes a team's own label for a service when they set one", async () => {
		let { db, team } = await createFixture();

		let monitor = await db.create(
			monitors,
			{
				id: generateUUID(),
				team_id: team.id,
				author_id: "member-1",
				enabled_at: Date.now(),
				name: "prod-web-01",
				url: "https://example.com",
			},
			{ touch: true, returnRow: true },
		);

		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Acme Status",
				slug: "labelled-status",
				title: "Acme Status",
				description: null,
				logo_url: null,
				custom_domain: null,
				is_public: true,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		await db.create(statusPageMonitors, {
			status_page_id: page.id,
			monitor_id: monitor.id,
			display_name: "Website",
			order: 0,
		});

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("Website");
		expect(body).not.toContain("prod-web-01");
	});

	/**
	 * A cleared label field holds whitespace, so the display must still fall
	 * back to the monitor's own name.
	 */
	test("falls back to the monitor's own name when the label is blank rather than unset", async () => {
		let { db, team } = await createFixture();

		let monitor = await db.create(
			monitors,
			{
				id: generateUUID(),
				team_id: team.id,
				author_id: "member-1",
				enabled_at: Date.now(),
				name: "Checkout",
				url: "https://example.com",
			},
			{ touch: true, returnRow: true },
		);

		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Acme Status",
				slug: "blank-label-status",
				title: "Acme Status",
				description: null,
				logo_url: null,
				custom_domain: null,
				is_public: true,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		await db.create(statusPageMonitors, {
			status_page_id: page.id,
			monitor_id: monitor.id,
			display_name: "   ",
			order: 0,
		});

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("Checkout");
	});

	/**
	 * A status page is world-readable, so it publishes only domain-wide
	 * coverage — the domain, its records, and the values they resolve to
	 * stay in the owner's infrastructure map.
	 */
	test("labels a DNS monitor by its domain-wide coverage, and leaks no record of it", async () => {
		let { db, team } = await createFixture();

		let dnsMonitor = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Corporate DNS",
				domain: "internal-zone.example",
				zone_file_imported_at: Date.now(),
				interval_seconds: 86_400,
				next_due_at: null,
				is_enabled: true,
				last_checked_at: Date.now(),
				last_status: "ok",
			},
			{ touch: true, returnRow: true },
		);

		await db.create(
			dnsMonitorRecords,
			{
				id: generateUUID(),
				dns_monitor_id: dnsMonitor.id,
				name: "vpn.internal-zone.example",
				record_type: "A",
				value: "203.0.113.10",
				source: "zone_file",
				is_enabled: true,
				status: "ok",
				first_seen_at: Date.now(),
				last_seen_at: Date.now(),
				last_checked_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Acme Status",
				slug: "acme-dns",
				title: "Acme Status",
				description: null,
				logo_url: null,
				custom_domain: null,
				is_public: true,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		await db.create(statusPageDnsMonitors, {
			id: generateUUID(),
			status_page_id: page.id,
			dns_monitor_id: dnsMonitor.id,
			display_name: null,
			order: 0,
		});

		serveSummaries([]);

		let response = await get(db, page.slug);
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("Corporate DNS");
		expect(body).toContain(intl.t("statusPage.dns.coverage"));
		expect(body).toContain("Operational");
		expect(body).not.toContain("internal-zone.example");
		expect(body).not.toContain("vpn.internal-zone.example");
		expect(body).not.toContain("203.0.113.10");
	});

	/**
	 * The name is the team's own words for the journey; the spec it was written from is
	 * credentialed, and a status page is world-readable.
	 */
	test("renders an attached flow monitor by name, and leaks nothing of its source", async () => {
		let { db, team } = await createFixture();
		let flow = await createFlowMonitor(db, team.id, "Sign in and check out", "up");
		let page = await createPublicPage(db, team.id, "acme-flow");

		await db.create(statusPageFlowMonitors, {
			id: generateUUID(),
			status_page_id: page.id,
			flow_monitor_id: flow.id,
			display_name: null,
			order: 0,
		});

		serveSummaries([]);

		let response = await get(db, page.slug);
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("Sign in and check out");
		expect(body).toContain("Operational");
		expect(body).not.toContain("hunter2-secret");
		expect(body).not.toContain("/session");
	});

	/**
	 * An `error` run means this app could not find out — an unparseable spec, a host the
	 * team has not verified, a run past its caps. Publishing that as an outage would tell a
	 * customer's own users their service is down for a reason that is ours, so the card
	 * reads neutral and the banner still speaks only for what was actually measured.
	 */
	test("shows an errored flow as unknown and keeps it out of the overall status", async () => {
		let { db, team } = await createFixture();
		let flow = await createFlowMonitor(db, team.id, "Sign in and check out", "error");
		let page = await createPublicPage(db, team.id, "acme-flow-error");

		await db.create(statusPageFlowMonitors, {
			id: generateUUID(),
			status_page_id: page.id,
			flow_monitor_id: flow.id,
			display_name: null,
			order: 0,
		});

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("Sign in and check out");
		expect(body).toContain(intl.t("statusPage.status.unknown"));
		/** The card wears the neutral chip and mark, never the ones an outage is published with. */
		expect(body).toContain('data-color="neutral"');
		expect(body).toContain("lucide-circle-minus");
		expect(body).not.toContain("lucide-circle-x");
		expect(body).toContain(intl.t("statusPage.banner.operational"));
	});

	/** A team publishes the journey under its own label, exactly as for every other type. */
	test("publishes a team's own label for a flow when they set one", async () => {
		let { db, team } = await createFixture();
		let flow = await createFlowMonitor(db, team.id, "flow-prod-checkout-v2", "down");
		let page = await createPublicPage(db, team.id, "acme-flow-label");

		await db.create(statusPageFlowMonitors, {
			id: generateUUID(),
			status_page_id: page.id,
			flow_monitor_id: flow.id,
			display_name: "Checkout",
			order: 0,
		});

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("Checkout");
		expect(body).not.toContain("flow-prod-checkout-v2");
		expect(body).toContain(intl.t("statusPage.banner.down"));
	});

	/**
	 * `getTeamHttpSummaries` queries Analytics Engine for every team regardless
	 * of its monitors, so the SQL stub is required even here. The canonical
	 * link always resolves to the product's own origin.
	 */
	test("emits the canonical URL and the page's own description in <head>", async () => {
		let { db, team } = await createFixture();

		let page = await db.create(
			statusPages,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Acme Status",
				slug: "acme-seo",
				title: "Acme Status",
				description: "Live availability for every Acme service.",
				logo_url: null,
				custom_domain: null,
				is_public: true,
				show_overall_status: true,
			},
			{ touch: true, returnRow: true },
		);

		serveSummaries([]);

		let response = await get(db, page.slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain(
			`<link rel="canonical" href="${SEO.baseUrl}${routes.statusPage.href({ slug: page.slug })}" />`,
		);
		expect(body).toContain(
			'<meta name="description" content="Live availability for every Acme service." />',
		);
	});

	/**
	 * `max-age=60` mirrors the KV TTL behind the page, keeping responses as
	 * fresh as their source; `Vary` covers both dimensions the markup is
	 * translated on, so a shared cache serves each viewer their own language.
	 */
	/**
	 * Regression: `show_on_status_page` was stored and edited but the page never read
	 * maintenance windows, so the flag customers set had no effect anywhere.
	 */
	test("lists maintenance the team published, and none it hid from status pages", async () => {
		let { db, team } = await createFixture();
		let page = await createPublicPage(db, team.id, "acme-maintenance");
		let now = Date.now();
		let maintenanceWindows = bindModels(db).maintenanceWindows;
		let shown = unwrap(
			await maintenanceWindows.create({
				team_id: team.id,
				name: "Database upgrade",
				starts_at: now + 3_600_000,
				ends_at: now + 7_200_000,
				monitor_id: null,
			}),
		);
		unwrap(
			await maintenanceWindows.create({
				team_id: team.id,
				name: "Internal rotation",
				starts_at: now + 3_600_000,
				ends_at: now + 7_200_000,
				monitor_id: null,
				show_on_status_page: false,
			}),
		);

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("Database upgrade");
		expect(body).not.toContain("Internal rotation");
		expect(body).toContain(
			routes.statusPageMaintenanceEvent.href({ slug: page.slug, windowId: shown.id }),
		);
	});

	test("offers the maintenance feed as a webcal subscription and a Google Calendar link", async () => {
		let { db, team } = await createFixture();
		let page = await createPublicPage(db, team.id, "acme-subscribe");

		serveSummaries([]);

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("No maintenance is scheduled.");
		expect(body).toContain('href="webcal://uptime.test/status/acme-subscribe/maintenance.ics"');
		expect(body).toContain(
			`https://calendar.google.com/calendar/render?cid=${encodeURIComponent("webcal://uptime.test/status/acme-subscribe/maintenance.ics")}`,
		);
	});

	test("serves a public, revalidatable cache policy with a validator", async () => {
		let { db, team } = await createFixture();
		let page = await createPublicPage(db, team.id, "acme-cache");

		serveSummaries([]);

		let response = await get(db, page.slug);

		expect(response.status).toBe(200);
		expect(response.headers.get("Cache-Control")).toBe(
			"public, max-age=60, stale-while-revalidate=300",
		);
		expect(response.headers.get("Cache-Tag")).toBe("status-page:acme-cache");
		expect(response.headers.get("Vary")).toBe("Accept-Language");
		expect(response.headers.get("ETag")).toMatch(/^W\/".+"$/);
	});

	/**
	 * The rendered timestamp is rounded to the cache window, so a second
	 * render inside that window is byte-identical and the viewer's tag
	 * still matches.
	 */
	test("answers a viewer holding the current copy with a 304 and no body", async () => {
		let { db, team } = await createFixture();
		let page = await createPublicPage(db, team.id, "acme-conditional");

		serveSummaries([]);

		let first = await get(db, page.slug);
		let tag = first.headers.get("ETag");
		expect(tag).not.toBeNull();
		expect(await first.text()).not.toBe("");

		let second = await get(db, page.slug, tag === null ? undefined : { "If-None-Match": tag });

		expect(second.status).toBe(304);
		expect(second.headers.get("ETag")).toBe(tag);
		expect(second.headers.get("Cache-Control")).toBe(
			"public, max-age=60, stale-while-revalidate=300",
		);
		expect(await second.text()).toBe("");
	});
});

describe("GET /status/:slug with a theme", () => {
	/** A theme that lists each service with the status pieces the theme components draw. */
	let THEME = {
		layout: [
			'<div class="custom-theme"><h1>{{ page.title | upcase }}</h1>',
			"<status-banner status={{ overall_status }}></status-banner>",
			"{% for monitor in monitors %}{% render 'row', monitor: monitor %}{% endfor %}",
			"<p>{{ page.description }}</p></div>",
		].join("\n"),
		partials: {
			row: [
				'<section class="row"><status-icon status={{ monitor.status }}></status-icon>',
				"<strong>{{ monitor.name }}</strong>",
				"<status-badge status={{ monitor.status }}></status-badge>",
				"<uptime-bar history={{ monitor.history }}></uptime-bar></section>",
			].join("\n"),
		},
	};

	/** A public page with one attached monitor, its theme compiled and stored as a save would. */
	async function createThemedPage(enabled: boolean) {
		let { db, team } = await createFixture();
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
		let page = await createPublicPage(db, team.id, `themed-${generateUUID()}`);
		await db.create(statusPageMonitors, {
			status_page_id: page.id,
			monitor_id: monitor.id,
			display_name: null,
			order: 0,
		});
		let templates = unwrap(compileTheme(THEME, themeComponents(intl.t), intl.t));
		unwrap(
			await bindModels(db).statusPages.saveTheme(page.id, { source: THEME, templates, enabled }),
		);
		serveSummaries([
			{
				monitorId: monitor.id,
				totalChecks: 10,
				upChecks: 10,
				degradedChecks: 0,
				downChecks: 0,
				maxResponseTimeMs: 120,
			},
		]);
		return { db, page };
	}

	test("renders the page through its theme, with the theme components", async () => {
		let { db, page } = await createThemedPage(true);

		let response = await get(db, page.slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain('class="custom-theme"');
		expect(body).toContain("ACME STATUS");
		expect(body).toContain("<strong>Homepage</strong>");
		expect(body).toContain("All Systems Operational");
		expect(body).toContain("Operational");
		expect(body).toContain("90 days ago");
		expect(body).not.toContain("Scheduled maintenance");
		expect(body).toContain('"@type":"WebPage"');
	});

	test("keeps the built-in design while the theme is turned off", async () => {
		let { db, page } = await createThemedPage(false);

		let body = await (await get(db, page.slug)).text();

		expect(body).not.toContain('class="custom-theme"');
		expect(body).toContain("Scheduled maintenance");
		expect(body).toContain("Homepage");
	});

	test("prints the team's own text as text, never as markup", async () => {
		let { db, page } = await createThemedPage(true);
		await db.update(statusPages, page.id, { description: "<script>alert(1)</script>" });

		let body = await (await get(db, page.slug)).text();

		expect(body).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
		expect(body).not.toContain("<script>alert(1)");
	});

	test("falls back to the built-in design when the theme fails while running", async () => {
		let { db, page } = await createThemedPage(true);
		let runaway = unwrap(Liquid.parse("{% for i in (1..1000000) %}x{% endfor %}"));
		await db.update(statusPages, page.id, {
			theme_templates: { layout: runaway, partials: {} },
		});

		let response = await get(db, page.slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain("Scheduled maintenance");
		expect(body).not.toContain("xxxxxxxx");
	});
});
