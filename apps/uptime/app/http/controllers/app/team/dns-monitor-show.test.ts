/**
 * Tests for the DNS monitor detail page controller. Fake middleware seeds
 * `ctx.team`/`ctx.membership`/`ctx.teams` and auth state in place of the real
 * `auth`/`requireUser`/`requireTeam` chain. The uptime bar and check history live behind
 * `Frame`s, so those are asserted only as frames; the record list renders inline and is
 * asserted in full, including an RRset edit read as a removal plus an addition.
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
import type { InsertDnsMonitorRecord, SelectMembership, SelectTeam } from "~/database/schema";

import { teamAccess } from "~/app/http/middleware/access";
import i18n from "~/app/http/middleware/i18n";
import models from "~/app/http/middleware/models";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { dnsMonitorRecords, dnsMonitors, memberships, teams } from "~/database/schema";
import routes from "~/routes/web";

let { handler } = (await import("./dns-monitor-show")).default as { handler: RequestHandler<any> };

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

/** Inserts one tracked record, defaulting to a watched record that resolved. */
async function seedRecord(
	db: Database,
	monitorId: string,
	overrides: Partial<InsertDnsMonitorRecord> &
		Pick<InsertDnsMonitorRecord, "name" | "record_type" | "value">,
) {
	return await db.create(
		dnsMonitorRecords,
		{
			id: generateUUID(),
			dns_monitor_id: monitorId,
			source: "resolver",
			is_enabled: true,
			status: "ok",
			first_seen_at: 0,
			last_seen_at: 0,
			last_checked_at: 0,
			...overrides,
		},
		{ touch: true, returnRow: true },
	);
}

/**
 * The CSS declarations a rendered element's classes resolve to, read out of the `<style>`
 * tags the renderer emits — `css()` mixins turn into generated class names, so a layout
 * assertion has to compare declarations. Each tag holds one class, read whole with its nested blocks.
 */
function declarationsFor(html: string, classAttribute: string): string {
	let rules = new Map<string, string>();
	for (let [, name = "", sheet = ""] of html.matchAll(
		/<style data-rmx-style="([^"]+)">(.*?)<\/style>/gs,
	)) {
		for (let [, body = ""] of sheet.matchAll(new RegExp(`\\.${name}\\s*\\{([\\s\\S]*)\\}`, "g"))) {
			rules.set(name, (rules.get(name) ?? "") + body);
		}
	}

	return classAttribute
		.split(/\s+/)
		.map((name) => rules.get(name) ?? "")
		.join("");
}

/**
 * How many elements the page draws in the destructive tone, the signal "something is wrong".
 * Stylesheets are left out, since their selectors name the tone too.
 */
function dangerCount(html: string): number {
	return html.replace(/<style[^>]*>.*?<\/style>/gs, "").match(/data-color="danger"/g)?.length ?? 0;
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

/** Minimal request-scoped HTML renderer standing in for the app's `render()` middleware, with `resolveFrame` left a no-op for this single-request page test. */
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
	router.map(routes.app.team.dnsMonitors.show, {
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
			routes.app.team.dnsMonitors.show.href({ team: team.slug, monitorId }),
			"https://uptime.test",
		),
	);

	return router.fetch(request);
}

describe("dnsMonitorShow", () => {
	/**
	 * The history bar, the result summary and the check log are their own fragments now, so
	 * the page only has to promise the frames that will fetch them.
	 */
	test("renders the monitor's configuration and the fragment frames", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Production DNS",
				domain: "example.com",
			},
			{ touch: true, returnRow: true },
		);

		let response = await send(db, team, membership, monitor.id);
		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toContain("Production DNS");
		expect(body).toContain("example.com");
		expect(body).toContain(
			routes.app.team.dnsMonitors.cards.uptimeHistory.href({
				team: team.slug,
				monitorId: monitor.id,
			}),
		);
		expect(body).toContain(
			routes.app.team.dnsMonitors.cards.results.href({ team: team.slug, monitorId: monitor.id }),
		);
		expect(body).toContain(
			routes.app.team.dnsMonitors.cards.checkHistory.href({
				team: team.slug,
				monitorId: monitor.id,
			}),
		);
	});

	/**
	 * One of two seeded records is watched, so the discovered record offers accepting it
	 * while the accepted one offers the reverse control.
	 */
	test("lists every tracked record with its state and a control that says what watching it would do", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{ id: generateUUID(), team_id: team.id, name: "Acme DNS", domain: "acme.test" },
			{ touch: true, returnRow: true },
		);

		await seedRecord(db, monitor.id, {
			name: "acme.test",
			record_type: "MX",
			value: "10 mail.acme.test",
			status: "ok",
		});
		await seedRecord(db, monitor.id, {
			name: "acme.test",
			record_type: "MX",
			value: "20 mail.attacker.test",
			source: "resolver",
			is_enabled: false,
			status: "new",
		});

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("10 mail.acme.test");
		expect(body).toContain("20 mail.attacker.test");
		expect(body).toContain("New");
		expect(body).toContain("1 of 2");
		expect(body).toContain("Watch");
		expect(body).toContain("Stop watching");
		expect(body).toContain(routes.actions.monitor.dns.toggleRecord.href({ team: team.slug }));
	});

	/**
	 * "Stop watching" broke over two lines when the column sized to the header, so the column
	 * sizes to its content instead — `1%` plus a cell that refuses to wrap. The records table
	 * renders as the page's only inline table, so its last cells are the watch column's.
	 */
	test("sizes the watch column to its control, so the longer label stays on one line", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{ id: generateUUID(), team_id: team.id, name: "Acme DNS", domain: "acme.test" },
			{ touch: true, returnRow: true },
		);

		await seedRecord(db, monitor.id, { name: "acme.test", record_type: "A", value: "192.0.2.1" });

		let body = await (await send(db, team, membership, monitor.id)).text();

		let header = [...body.matchAll(/<th[^>]*class="([^"]*)"/g)].at(-1);
		let cell = [...body.matchAll(/<td[^>]*class="([^"]*)"/g)].at(-1);

		for (let match of [header, cell]) {
			let declarations = declarationsFor(body, match?.[1] ?? "");
			expect(declarations).toContain("white-space: nowrap");
			expect(declarations).toContain("inline-size: 1%");
		}
	});

	/**
	 * A record identified by `(name, type, value)` cannot express an edit inside an RRset that
	 * holds more than one record: the old value stops resolving and the new one has no row, so
	 * the page shows both, side by side, as the removal and the addition they are.
	 */
	test("shows an edit inside a multi-record RRset as the removal and the addition it is", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{ id: generateUUID(), team_id: team.id, name: "Acme DNS", domain: "acme.test" },
			{ touch: true, returnRow: true },
		);

		await seedRecord(db, monitor.id, {
			name: "acme.test",
			record_type: "MX",
			value: "10 old.acme.test",
			status: "missing",
		});
		await seedRecord(db, monitor.id, {
			name: "acme.test",
			record_type: "MX",
			value: "10 new.acme.test",
			is_enabled: false,
			status: "new",
		});

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("Missing");
		expect(body).toContain("New");
		expect(body).not.toContain("Changed");
	});

	/**
	 * A proxied zone commonly has a declared record that simply never resolves, so an unwatched
	 * `missing` record renders neutrally, reserving the destructive tone for real trouble. Since
	 * the page's own controls also draw that tone, danger counts are compared as deltas.
	 */
	test("draws a declared but unresolved record neutrally, and a watched missing one as a failure", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{ id: generateUUID(), team_id: team.id, name: "Acme DNS", domain: "acme.test" },
			{ touch: true, returnRow: true },
		);

		let baseline = dangerCount(await (await send(db, team, membership, monitor.id)).text());

		await seedRecord(db, monitor.id, {
			name: "proxied.acme.test",
			record_type: "A",
			value: "192.0.2.1",
			source: "zone_file",
			is_enabled: false,
			status: "missing",
			last_seen_at: null,
		});

		let declaredOnly = await (await send(db, team, membership, monitor.id)).text();
		expect(declaredOnly).toContain("Zone file");
		expect(dangerCount(declaredOnly)).toBe(baseline);

		await seedRecord(db, monitor.id, {
			name: "acme.test",
			record_type: "A",
			value: "192.0.2.9",
			status: "missing",
		});

		let withWatched = await (await send(db, team, membership, monitor.id)).text();
		expect(dangerCount(withWatched)).toBe(baseline + 1);
	});

	test("shows the registration the registry last published", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Production DNS",
				domain: "example.com",
				registration_status: "expiring",
				registration_expires_at: Date.UTC(2026, 10, 1),
				registrar: "Example Registrar, LLC",
				registration_epp_statuses: ["clientTransferProhibited"],
				registration_checked_at: Date.UTC(2026, 9, 8),
			},
			{ touch: true, returnRow: true },
		);

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("Registration");
		expect(body).toContain("Expiring");
		expect(body).toContain("Example Registrar, LLC");
		expect(body).toContain("clientTransferProhibited");
		expect(body).toContain("2026");
	});

	test("says the registry hid the registrant rather than calling it unpublished", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Production DNS",
				domain: "example.com",
				registration_status: "valid",
				registrar: "Example Registrar, LLC",
				registration_redacted: ["registrant.name", "registrant.organization"],
				registration_checked_at: Date.UTC(2026, 9, 8),
			},
			{ touch: true, returnRow: true },
		);

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("Registrant");
		expect(body).toContain("Hidden by the registry");
		expect(body).toContain("Example Registrar, LLC");
	});

	test("explains a registration the registry cannot publish", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Swiss DNS",
				domain: "example.ch",
				registration_status: "unavailable",
				registration_error: "unsupported-tld",
			},
			{ touch: true, returnRow: true },
		);

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("Unavailable");
		expect(body).toContain("does not publish registration data over RDAP");
	});

	test("reads a monitor never looked up as not looked up yet", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await db.create(
			dnsMonitors,
			{ id: generateUUID(), team_id: team.id, name: "New DNS", domain: "example.com" },
			{ touch: true, returnRow: true },
		);

		let body = await (await send(db, team, membership, monitor.id)).text();

		expect(body).toContain("Not looked up yet");
		expect(body).not.toContain("does not publish registration data");
	});

	test("404s for a monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(db, team, membership, generateUUID());
		expect(response.status).toBe(404);
	});
});
