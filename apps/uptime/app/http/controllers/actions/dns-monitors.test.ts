/**
 * Tests the DNS monitor actions: create, update, delete, manual check,
 * review submission, record toggle, and zone-file re-import. The DoH
 * endpoint each path resolves through is stubbed with MSW, so a test can
 * count exactly how many queries a request sent. Alerts route through a
 * recording mail transport, so nothing leaves the process. `waitUntil` and
 * the in-memory `PING_RESULTS` dataset are doubled so a test can await the
 * billing and analytics work a response defers.
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnalyticsEngineMock } from "@sdxc/cloudflare-mocks";

import billing from "@sdxc/billing/middleware";
import { createAnalyticsEngine, createEnv, createKVNamespace } from "@sdxc/cloudflare-mocks";
import { database } from "@sdxc/database-middleware";
import { CLOUDFLARE } from "@sdxc/doh";
import { MemoryTransport } from "@sdxc/mail/memory";
import mail from "@sdxc/mail/middleware";
import { generateUUID } from "@sdxc/uuid/v4";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { createCookie } from "remix/cookie";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { formData } from "remix/middleware/form-data";
import { render } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { createRouter, type Middleware } from "remix/router";
import { createMemorySessionStorage } from "remix/session-storage/memory";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { DnsRecordType } from "~/app/models/dns-monitor-records";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { MAIL_FROM } from "~/app/emails/sender";
import { teamAccess } from "~/app/http/middleware/access";
import i18n from "~/app/http/middleware/i18n";
import { assetResolver } from "~/app/initializers/assets";
import { mail as emailRegistry } from "~/app/initializers/mail";
import { MAX_ZONE_FILE_BYTES } from "~/app/services/zone-file";
import { billedEvents, createRevokedSubscription, createTestBilling } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import {
	dnsMonitorRecords,
	dnsMonitorResults,
	dnsMonitors,
	memberships,
	teams,
} from "~/database/schema";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/**
 * Work the check action defers to `waitUntil`, held here so a test can
 * await the meter event once the response has returned.
 */
let deferred: Promise<unknown>[] = [];

/**
 * The dataset `writePingResult` reports to, held at module scope because
 * the actions capture `env` on import. Enforces the platform's cardinality
 * and size limits on every point written; `beforeEach` resets it between tests.
 */
let pingResults: AnalyticsEngineMock = createAnalyticsEngine();

/** `waitUntil` collects deferred work so a test can await it once the response returns. */
vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({ PING_RESULTS: pingResults, KV: createKVNamespace() }),
	waitUntil: (promise: Promise<unknown>) => {
		deferred.push(promise);
	},
}));

let { default: models } = await import("~/app/http/middleware/models");
let {
	createDnsMonitor,
	updateDnsMonitor,
	deleteDnsMonitor,
	checkDnsMonitor,
	reviewDnsMonitor,
	toggleDnsMonitorRecord,
	importDnsMonitorZoneFile,
} = await import("./dns-monitors");
let { handler: dnsMonitorReview } = (await import("../app/team/dns-monitor-review"))
	.default as unknown as { handler: unknown };
let { MAX_DNS_MONITORS_PER_TEAM } = await import("~/app/models/dns-monitors");

const DOH_URL = CLOUDFLARE.url;

/** The expiry every registry answer below carries, far outside any warning window. */
const REGISTRY_EXPIRY = "2030-01-01T00:00:00.000Z";

/**
 * The RDAP bootstrap file and a `.com` registry, kept across `resetHandlers()`: "Check now"
 * looks the registration up beside every sweep, so each check test reaches both.
 */
let server = setupServer(
	http.get("https://data.iana.org/rdap/dns.json", () =>
		HttpResponse.json({
			version: "1.0",
			publication: "2026-10-01T00:00:00Z",
			services: [[["com"], ["https://rdap.verisign.com/com/v1/"]]],
		}),
	),
	http.get("https://rdap.verisign.com/com/v1/domain/:name", ({ params }) =>
		HttpResponse.json({
			objectClassName: "domain",
			ldhName: String(params.name).toUpperCase(),
			status: ["client transfer prohibited"],
			events: [{ eventAction: "expiration", eventDate: REGISTRY_EXPIRY }],
			entities: [
				{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Example Registrar"]]] },
			],
		}),
	),
);

/** How many DoH queries the request under test sent — zero is the assertion that matters. */
let queries = 0;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** The DoH JSON envelope, in the shape a handler needs to answer one query. */
interface DohBody {
	Status?: number;
	Answer?: { name: string; type: number; TTL: number; data: string }[];
}

/**
 * Answers the sweep: one `A` record at every name, nothing of any other type. Every answer
 * is counted, so a test can prove a refused request resolved nothing at all.
 */
function stubResolver(bodies: Record<string, DohBody> = {}) {
	let answers: Record<string, DohBody> = {
		A: { Status: 0, Answer: [{ name: "example.com", type: 1, TTL: 60, data: "1.2.3.4" }] },
		...bodies,
	};

	server.use(
		http.get(DOH_URL, ({ request }) => {
			queries++;
			let type = new URL(request.url).searchParams.get("type") ?? "";
			return HttpResponse.json(answers[type] ?? { Status: 0 });
		}),
	);
}

/**
 * The platform the action bills against, replaced per test so one check's meter events
 * cannot be read back by the next. It is a real implementation, so the events asserted
 * below are the ones the action actually built.
 */
let testBilling = createTestBilling();

beforeEach(() => {
	testBilling = createTestBilling();
	pingResults.reset();
	deferred = [];
	queries = 0;
});

/**
 * Every event the action billed, once the work it deferred has settled, as the fields that
 * describe *what* was billed: the id and the timestamp on a record are the platform's own.
 */
async function ingestedEvents() {
	await Promise.all(deferred.splice(0));

	return (await billedEvents(testBilling)).map(
		({ name, customerExternalId, externalId, metadata }) => ({
			name,
			customerExternalId,
			externalId,
			metadata,
		}),
	);
}

/**
 * Installs `ctx.team`/`ctx.membership`/`ctx.teams` and the signed-in viewer directly, standing
 * in for `requireUser`/`requireTeam`, so a refused form can draw its page again.
 */
function teamContextMiddleware(team: SelectTeam, membership: SelectMembership): Middleware {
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
		return teamAccess(ctx, next);
	};
}

/** Posts a form body to one of the DNS monitor actions through the real action and a real database. */
async function postDnsMonitorAction(
	action: unknown,
	route: { method: string; href: (params: { team: string }) => string },
	team: SelectTeam,
	membership: SelectMembership,
	db: ReturnType<typeof createTestDatabase>["db"],
	body: Record<string, string> | URLSearchParams,
	headers: Record<string, string> = {},
) {
	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			billing({ provider: () => testBilling }),
			formData(),
			mail({ transport: new MemoryTransport(), from: MAIL_FROM, mail: emailRegistry }),
		],
	});
	/**
	 * Casts `router.map` itself so this helper can map several
	 * differently-shaped routes while keeping type-checking everywhere else.
	 */
	(router.map as (target: unknown, handler: unknown) => void)(route, {
		/**
		 * `i18n` because the toasts and the cap message are locale keys, and the document
		 * chain because a refused form is drawn again.
		 */
		middleware: [
			teamContextMiddleware(team, membership),
			i18n,
			testAssets(),
			render({ assets: assetResolver }),
		],
		handler: action,
	});

	/** `del(...)` routes (e.g. `delete-dns-monitor`) only match a real HTTP `DELETE` request. */
	let request = new Request(`https://uptime.test${route.href({ team: team.slug })}`, {
		method: route.method,
		body: body instanceof URLSearchParams ? body : new URLSearchParams(body),
		headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
	});

	return router.fetch(request);
}

async function createTeamRow(db: ReturnType<typeof createTestDatabase>["db"]) {
	return await db.create(
		teams,
		{
			id: generateUUID(),
			owner_id: generateUUID(),
			name: "Acme",
			slug: `acme-${generateUUID()}`,
			logo: null,
		},
		{ touch: true, returnRow: true },
	);
}

async function createMembershipRow(
	db: ReturnType<typeof createTestDatabase>["db"],
	teamId: string,
) {
	return await db.create(
		memberships,
		{ id: generateUUID(), team_id: teamId, subject_id: generateUUID(), role: "admin" },
		{ touch: true, returnRow: true },
	);
}

/** Seeds a monitor owned by `teamId`, which is what every record-level action needs to exist. */
async function createMonitorRow(
	db: ReturnType<typeof createTestDatabase>["db"],
	teamId: string,
	overrides: Record<string, unknown> = {},
) {
	return await db.create(
		dnsMonitors,
		{
			id: generateUUID(),
			team_id: teamId,
			name: "Example domain",
			domain: "example.com",
			zone_file_imported_at: null,
			interval_seconds: 86_400,
			is_enabled: true,
			last_checked_at: null,
			last_status: null,
			...overrides,
		},
		{ touch: true, returnRow: true },
	);
}

/** Seeds one tracked record, which is the baseline a check diffs its answers against. */
async function createRecordRow(
	db: ReturnType<typeof createTestDatabase>["db"],
	monitorId: string,
	overrides: {
		name?: string;
		record_type?: DnsRecordType;
		value?: string;
		is_enabled?: boolean;
	} = {},
) {
	return await db.create(
		dnsMonitorRecords,
		{
			id: generateUUID(),
			dns_monitor_id: monitorId,
			name: overrides.name ?? "example.com",
			record_type: overrides.record_type ?? "A",
			value: overrides.value ?? "1.2.3.4",
			source: "resolver",
			is_enabled: overrides.is_enabled ?? true,
			status: "ok",
			first_seen_at: Date.now(),
			last_seen_at: Date.now(),
			last_checked_at: null,
		},
		{ touch: true, returnRow: true },
	);
}

/** Minimal well-formed DNS monitor form body. */
function dnsMonitorBody(overrides: Record<string, string> = {}): Record<string, string> {
	return {
		name: "Example domain",
		domain: "example.com",
		interval_seconds: "86400",
		is_enabled: "true",
		...overrides,
	};
}

describe("POST /actions/:team/create-dns-monitor", () => {
	test("creates a DNS monitor, discovers its apex records, and redirects to the review screen", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		let response = await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody(),
		);

		let created = await db.findOne(dnsMonitors, { where: { team_id: team.id } });
		expect(created?.name).toBe("Example domain");
		expect(created?.domain).toBe("example.com");
		expect(created?.zone_file_imported_at).toBeNull();

		let records = await db.findMany(dnsMonitorRecords, {
			where: { dns_monitor_id: created!.id },
		});
		expect(records).toHaveLength(1);
		expect(records[0]?.value).toBe("1.2.3.4");
		expect(records[0]?.source).toBe("resolver");

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.review.href({ team: team.slug, monitorId: created!.id }),
		);
	});

	test("imports the names a pasted zone file declares, and keeps a declared-but-unresolved record unwatched", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		let response = await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody({ zone_file: "www\t1\tIN\tA\t5.6.7.8 ; secret-comment" }),
		);

		expect(response.status).toBe(303);
		let created = await db.findOne(dnsMonitors, { where: { team_id: team.id } });
		expect(created?.zone_file_imported_at).not.toBeNull();

		let records = await db.findMany(dnsMonitorRecords, {
			where: { dns_monitor_id: created!.id },
		});
		let declared = records.find((record) => record.value === "5.6.7.8");
		expect(declared?.name).toBe("www.example.com");
		expect(declared?.source).toBe("zone_file");
		expect(declared?.is_enabled).toBeFalsy();
		expect(declared?.status).toBe("missing");

		let resolved = records.find(
			(record) => record.name === "www.example.com" && record.source === "resolver",
		);
		expect(resolved?.is_enabled).toBeTruthy();
	});

	/**
	 * The paste is a map of somebody's infrastructure. It is parsed and dropped,
	 * so every stored byte belongs to a record we now monitor — a comment is
	 * the clearest probe for that, since nothing legitimate would store one.
	 */
	test("stores no trace of the pasted zone file itself", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody({ zone_file: "www\t1\tIN\tA\t5.6.7.8 ; secret-comment" }),
		);

		let created = await db.findOne(dnsMonitors, { where: { team_id: team.id } });
		let records = await db.findMany(dnsMonitorRecords, {
			where: { dns_monitor_id: created!.id },
		});

		expect(JSON.stringify({ created, records })).not.toContain("secret-comment");
	});

	/** The sweep is the expensive half of a create, run only once validation accepts the form. */
	test("draws the form again with what was typed and the name to fix, creating no row", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		let response = await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody({ name: "", zone_file: "www 300 IN A 192.0.2.1" }),
		);

		expect(response.status).toBe(422);
		expect(response.headers.get("Location")).toBeNull();

		let body = await response.text();
		expect(body).toContain(en.page.dnsMonitors.form.issues.summary);
		expect(body).toContain(en.page.dnsMonitors.form.issues.name);
		expect(body).not.toContain(en.page.dnsMonitors.form.issues.domain);
		expect(body).toContain("www 300 IN A 192.0.2.1</textarea>");
		expect(await db.count(dnsMonitors, { where: { team_id: team.id } })).toBe(0);
		expect(queries).toBe(0);
	});

	test("keeps an oversized paste in the form and says why it was refused, creating no row", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let paste = `; ${"x".repeat(MAX_ZONE_FILE_BYTES)}`;

		let response = await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody({ name: "Production DNS", zone_file: paste }),
		);

		expect(response.status).toBe(422);

		let body = await response.text();
		expect(body).toContain('value="Production DNS"');
		expect(body).toContain(`${paste}</textarea>`);
		expect(body).toContain("A zone file must be");
		expect(await db.count(dnsMonitors, { where: { team_id: team.id } })).toBe(0);
		expect(queries).toBe(0);
	});

	test("returns 422 once the team is at the per-team DNS-monitor cap, without creating a row", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		for (let i = 0; i < MAX_DNS_MONITORS_PER_TEAM; i++) {
			await createMonitorRow(db, team.id, { name: `Monitor ${i}`, domain: `example${i}.com` });
		}

		let response = await postDnsMonitorAction(
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			team,
			membership,
			db,
			dnsMonitorBody({ domain: "onetoomany.com" }),
		);

		expect(response.status).toBe(422);
		expect(await db.count(dnsMonitors, { where: { team_id: team.id } })).toBe(
			MAX_DNS_MONITORS_PER_TEAM,
		);
		expect(queries).toBe(0);
	});
});

describe("POST /actions/:team/update-dns-monitor", () => {
	test("updates an existing DNS monitor and redirects to it", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "Old name" });

		let response = await postDnsMonitorAction(
			updateDnsMonitor,
			routes.actions.monitor.dns.update,
			team,
			membership,
			db,
			dnsMonitorBody({ monitor_id: monitor.id, name: "New name" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);
		let updated = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(updated?.name).toBe("New name");
	});

	test("saves a new registration warning window and looks the domain up again on the next sweep", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "Acme" });
		await db.update(dnsMonitors, monitor.id, { registration_next_check_at: Date.now() + 1000 });

		await postDnsMonitorAction(
			updateDnsMonitor,
			routes.actions.monitor.dns.update,
			team,
			membership,
			db,
			dnsMonitorBody({ monitor_id: monitor.id, registration_warning_days: "60" }),
		);

		let updated = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(updated?.registration_warning_days).toBe(60);
		expect(updated?.registration_next_check_at).toBeNull();
	});

	test("keeps the stored warning window and lookup schedule when the body leaves the window out", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "Acme" });
		let nextCheck = Date.now() + 1000;
		await db.update(dnsMonitors, monitor.id, {
			registration_warning_days: 45,
			registration_next_check_at: nextCheck,
		});

		await postDnsMonitorAction(
			updateDnsMonitor,
			routes.actions.monitor.dns.update,
			team,
			membership,
			db,
			dnsMonitorBody({ monitor_id: monitor.id, name: "Renamed" }),
		);

		let updated = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(updated?.registration_warning_days).toBe(45);
		expect(updated?.registration_next_check_at).toBe(nextCheck);
	});

	test("404s when the monitor doesn't belong to the team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id, { name: "Someone else's" });

		let response = await postDnsMonitorAction(
			updateDnsMonitor,
			routes.actions.monitor.dns.update,
			team,
			membership,
			db,
			dnsMonitorBody({ monitor_id: monitor.id, name: "Hijacked" }),
		);

		expect(response.status).toBe(404);
		let unchanged = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(unchanged?.name).toBe("Someone else's");
	});

	test("draws the edit form again with what was typed when the name is blank, changing nothing", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "Original" });

		let response = await postDnsMonitorAction(
			updateDnsMonitor,
			routes.actions.monitor.dns.update,
			team,
			membership,
			db,
			dnsMonitorBody({ monitor_id: monitor.id, name: "", domain: "typed.example" }),
		);

		expect(response.status).toBe(422);

		let body = await response.text();
		expect(body).toContain('value="typed.example"');
		expect(body).toContain(en.page.dnsMonitors.form.issues.name);
		let unchanged = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(unchanged?.name).toBe("Original");
	});
});

describe("DELETE /actions/:team/delete-dns-monitor", () => {
	test("deletes an existing DNS monitor and redirects to the list", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "To delete" });

		let response = await postDnsMonitorAction(
			deleteDnsMonitor,
			routes.actions.monitor.dns.delete,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.index.href({ team: team.slug }),
		);
		expect(await db.findOne(dnsMonitors, { where: { id: monitor.id } })).toBeNull();
	});

	test("404s when the monitor doesn't belong to the team, without deleting it", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id, { name: "Not yours" });

		let response = await postDnsMonitorAction(
			deleteDnsMonitor,
			routes.actions.monitor.dns.delete,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(404);
		expect(await db.findOne(dnsMonitors, { where: { id: monitor.id } })).not.toBeNull();
	});

	test("rejects a missing monitor_id and redirects without deleting anything", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id, { name: "Still here" });

		let response = await postDnsMonitorAction(
			deleteDnsMonitor,
			routes.actions.monitor.dns.delete,
			team,
			membership,
			db,
			{ unrelated: "value" },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.index.href({ team: team.slug }),
		);
		expect(await db.findOne(dnsMonitors, { where: { id: monitor.id } })).not.toBeNull();
	});
});

describe("POST /actions/:team/check-dns-monitor", () => {
	test("refreshes the domain's registration beside the sweep", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		let checked = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(checked?.registration_status).toBe("valid");
		expect(checked?.registration_expires_at).toBe(Date.parse(REGISTRY_EXPIRY));
		expect(checked?.registrar).toBe("Example Registrar");
		expect(checked?.registration_epp_statuses).toEqual(["clientTransferProhibited"]);
		expect(checked?.registration_checked_at).not.toBeNull();
	});

	/** One name, every supported record type: ten DoH queries per domain. */
	test("sweeps every tracked name, records the result, and redirects to the monitor", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id);

		let response = await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);

		let checked = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(checked?.last_status).toBe("ok");
		expect(checked?.last_checked_at).not.toBeNull();

		let [stored] = await db.findMany(dnsMonitorResults, { where: { dns_monitor_id: monitor.id } });
		expect(stored?.records_checked).toBe(1);
		expect(stored?.queries_failed).toBe(0);
		expect(queries).toBe(10);
	});

	/**
	 * A record appearing beside the ones already tracked is a finding, imported
	 * unwatched so accepting it takes the user's own action, taken after review.
	 */
	test("reports a record nobody configured as new, and stores it unwatched", async () => {
		stubResolver({
			A: {
				Status: 0,
				Answer: [
					{ name: "example.com", type: 1, TTL: 60, data: "1.2.3.4" },
					{ name: "example.com", type: 1, TTL: 60, data: "6.6.6.6" },
				],
			},
		});
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		let checked = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(checked?.last_status).toBe("changed");

		let [stored] = await db.findMany(dnsMonitorResults, { where: { dns_monitor_id: monitor.id } });
		expect(stored?.records_new).toBe(1);

		let discovered = await db.findOne(dnsMonitorRecords, {
			where: { dns_monitor_id: monitor.id, value: "6.6.6.6" },
		});
		expect(discovered?.is_enabled).toBeFalsy();
		expect(discovered?.status).toBe("new");
	});

	/**
	 * A resolver's bad minute reports as `error`, and the record it could not
	 * query keeps the status it already had.
	 */
	test("records a failed query as an error without marking anything missing", async () => {
		server.use(
			http.get(DOH_URL, () => {
				queries++;
				return new HttpResponse(null, { status: 500 });
			}),
		);
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let record = await createRecordRow(db, monitor.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		let checked = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(checked?.last_status).toBe("error");

		let [stored] = await db.findMany(dnsMonitorResults, { where: { dns_monitor_id: monitor.id } });
		expect(stored?.queries_failed).toBe(10);
		expect(stored?.records_missing).toBe(0);

		let untouched = await db.findOne(dnsMonitorRecords, { where: { id: record.id } });
		expect(untouched?.status).toBe("ok");
	});

	test("404s when the monitor doesn't belong to the team, without resolving anything", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id, { name: "Not yours" });

		let response = await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(404);
		expect(queries).toBe(0);
		let unchanged = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(unchanged?.last_checked_at).toBeNull();
	});

	test("rejects a missing monitor_id and redirects without resolving anything", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		let response = await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ unrelated: "value" },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.index.href({ team: team.slug }),
		);
		expect(queries).toBe(0);
	});
});

describe("POST /actions/:team/check-dns-monitor billing", () => {
	test("bills exactly one ping for the whole sweep, keyed on the result row", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		let [stored] = await db.findMany(dnsMonitorResults, { where: { dns_monitor_id: monitor.id } });

		/**
		 * Seven queries, one ping: a domain monitor sells one monitored domain, so
		 * the sweep bills as a flat unit regardless of query count. The history
		 * row's id keys the event, keeping it distinct from the scheduled sweep's.
		 */
		expect(queries).toBe(10);
		expect(await ingestedEvents()).toEqual([
			{
				name: "ping",
				customerExternalId: team.owner_id,
				externalId: `ping:${stored?.id}`,
				metadata: { teamId: team.id, type: "dns", monitorId: monitor.id },
			},
		]);
	});

	test("bills nothing when the owner has no active subscription, and resolves nothing", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRevokedSubscription(db, team.owner_id);

		let response = await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(queries).toBe(0);
		expect(await ingestedEvents()).toEqual([]);
	});

	test("bills nothing for a monitor the team doesn't own", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(await ingestedEvents()).toEqual([]);
	});

	test("bills nothing when the submitted form is rejected", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ unrelated: "value" },
		);

		expect(await ingestedEvents()).toEqual([]);
	});
});

/**
 * A manual check matches a scheduled one in the dataset: same dimensions,
 * same vocabulary, one point per check, so a refused request leaves the
 * chart exactly as it was.
 */
describe("POST /actions/:team/check-dns-monitor analytics", () => {
	test("writes exactly one data point carrying DNS's own status and the team index", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		let [point] = pingResults.dataPoints;
		expect(pingResults.dataPoints).toHaveLength(1);
		expect(point?.blobs).toEqual([monitor.id, "dns", "ok"]);
		expect(point?.indexes).toEqual([team.id]);
		/**
		 * The sweep's latency is measured live, so only its shape is pinned. The
		 * three that follow are fixed: one row means one check, and DNS's own
		 * status vocabulary carries no HTTP code.
		 */
		let doubles = point?.doubles ?? [];
		expect(doubles).toHaveLength(4);
		expect(doubles[0]).toBeGreaterThanOrEqual(0);
		expect(doubles.slice(1)).toEqual([1, 0, 0]);
	});

	test("records `changed` as-is rather than remapping it onto HTTP's vocabulary", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRecordRow(db, monitor.id, { value: "9.9.9.9" });

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(pingResults.dataPoints).toHaveLength(1);
		expect(pingResults.dataPoints[0]?.blobs).toEqual([monitor.id, "dns", "changed"]);
	});

	test("writes no data point when the owner has no active subscription", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		await createRevokedSubscription(db, team.owner_id);

		await postDnsMonitorAction(
			checkDnsMonitor,
			routes.actions.monitor.dns.check,
			team,
			membership,
			db,
			{ monitor_id: monitor.id },
		);

		expect(pingResults.dataPoints).toHaveLength(0);
	});
});

describe("POST /actions/:team/review-dns-monitor", () => {
	test("watches the checked records and stores the rest disabled rather than deleting them", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let kept = await createRecordRow(db, monitor.id, { value: "1.2.3.4" });
		let declined = await createRecordRow(db, monitor.id, { value: "5.6.7.8" });

		let body = new URLSearchParams({ monitor_id: monitor.id });
		body.append("record_ids", kept.id);

		let response = await postDnsMonitorAction(
			reviewDnsMonitor,
			routes.actions.monitor.dns.review,
			team,
			membership,
			db,
			body,
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);

		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: kept.id } }))?.is_enabled,
		).toBeTruthy();
		/**
		 * Still there, and that is the invariant the whole diff rests on: a dropped record
		 * would be rediscovered as new on the very next check and alert forever.
		 */
		let stored = await db.findOne(dnsMonitorRecords, { where: { id: declined.id } });
		expect(stored).not.toBeNull();
		expect(stored?.is_enabled).toBeFalsy();
	});

	test("404s when the monitor doesn't belong to the team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id);
		let record = await createRecordRow(db, monitor.id, { is_enabled: false });

		let body = new URLSearchParams({ monitor_id: monitor.id });
		body.append("record_ids", record.id);

		let response = await postDnsMonitorAction(
			reviewDnsMonitor,
			routes.actions.monitor.dns.review,
			team,
			membership,
			db,
			body,
		);

		expect(response.status).toBe(404);
		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: record.id } }))?.is_enabled,
		).toBeFalsy();
	});
});

describe("POST /actions/:team/toggle-dns-monitor-record", () => {
	test("stops watching a record when the flag is absent", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let record = await createRecordRow(db, monitor.id);

		let response = await postDnsMonitorAction(
			toggleDnsMonitorRecord,
			routes.actions.monitor.dns.toggleRecord,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, record_id: record.id },
		);

		expect(response.status).toBe(303);
		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: record.id } }))?.is_enabled,
		).toBeFalsy();
	});

	test("starts watching a record, settling a newly discovered one", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let record = await createRecordRow(db, monitor.id, { is_enabled: false });

		await postDnsMonitorAction(
			toggleDnsMonitorRecord,
			routes.actions.monitor.dns.toggleRecord,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, record_id: record.id, is_enabled: "true" },
		);

		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: record.id } }))?.is_enabled,
		).toBeTruthy();
	});

	test("404s for a record that belongs to another monitor", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let otherMonitor = await createMonitorRow(db, team.id, { name: "Other" });
		let record = await createRecordRow(db, otherMonitor.id);

		let response = await postDnsMonitorAction(
			toggleDnsMonitorRecord,
			routes.actions.monitor.dns.toggleRecord,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, record_id: record.id },
		);

		expect(response.status).toBe(404);
		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: record.id } }))?.is_enabled,
		).toBeTruthy();
	});
});

describe("POST /actions/:team/import-dns-monitor-zone-file", () => {
	test("adds the names a fresh paste declares and records that an import happened", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);

		let response = await postDnsMonitorAction(
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, zone_file: "www\t1\tIN\tA\t5.6.7.8" },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.dnsMonitors.review.href({ team: team.slug, monitorId: monitor.id }),
		);

		let updated = await db.findOne(dnsMonitors, { where: { id: monitor.id } });
		expect(updated?.zone_file_imported_at).not.toBeNull();

		let names = await db.findMany(dnsMonitorRecords, { where: { dns_monitor_id: monitor.id } });
		expect(names.map((record) => record.name)).toContain("www.example.com");
	});

	/**
	 * A re-import preserves a visitor's earlier decision, so a declined record
	 * stays declined across every subsequent paste.
	 */
	test("leaves an already-declined record declined", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);
		let declined = await createRecordRow(db, monitor.id, { is_enabled: false });

		await postDnsMonitorAction(
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, zone_file: "@\t1\tIN\tA\t1.2.3.4" },
		);

		expect(
			(await db.findOne(dnsMonitorRecords, { where: { id: declined.id } }))?.is_enabled,
		).toBeFalsy();
	});

	test("404s when the monitor doesn't belong to the team, without resolving anything", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let otherTeam = await createTeamRow(db);
		let monitor = await createMonitorRow(db, otherTeam.id);

		let response = await postDnsMonitorAction(
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, zone_file: "www\t1\tIN\tA\t5.6.7.8" },
		);

		expect(response.status).toBe(404);
		expect(queries).toBe(0);
		expect(await db.count(dnsMonitorRecords, { where: { dns_monitor_id: monitor.id } })).toBe(0);
	});

	test("rejects an empty paste without importing anything, and asks for the file again", async () => {
		stubResolver();
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let membership = await createMembershipRow(db, team.id);
		let monitor = await createMonitorRow(db, team.id);

		let response = await postDnsMonitorAction(
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			team,
			membership,
			db,
			{ monitor_id: monitor.id, zone_file: "" },
		);

		expect(response.status).toBe(422);
		expect(await response.text()).toContain(en.actions.importDnsMonitorZoneFile.errors.generic);
		expect(queries).toBe(0);
		expect(await db.count(dnsMonitorRecords, { where: { dns_monitor_id: monitor.id } })).toBe(0);
	});
});

/**
 * Posts a paste and opens the review page it redirects to in the same session, as a browser does.
 * @returns The review page's markup, first as the redirect lands on it and then as a reload shows it.
 */
async function pasteAndReview(
	action: unknown,
	route: { method: string; href: (params: { team: string }) => string },
	body: (monitorId: string) => Record<string, string>,
): Promise<[landed: string, reloaded: string]> {
	stubResolver();
	let { db } = createTestDatabase();
	let team = await createTeamRow(db);
	let membership = await createMembershipRow(db, team.id);
	let monitor = await createMonitorRow(db, team.id);

	let cookie = createCookie("uptime-test-session", { secrets: ["test-secret"] });
	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			billing({ provider: () => testBilling }),
			formData(),
			session(cookie, createMemorySessionStorage()),
		],
	});
	let map = (target: unknown, handler: unknown) =>
		(router.map as (target: unknown, handler: unknown) => void)(target, handler);
	let middleware = [
		teamContextMiddleware(team, membership),
		i18n,
		testAssets(),
		render({ assets: assetResolver }),
	];
	map(route, { middleware, handler: action });
	map(routes.app.team.dnsMonitors.review, { middleware, handler: dnsMonitorReview });

	let posted = await router.fetch(
		new Request(`https://uptime.test${route.href({ team: team.slug })}`, {
			method: route.method,
			body: new URLSearchParams(body(monitor.id)),
			headers: { "content-type": "application/x-www-form-urlencoded" },
		}),
	);
	let Cookie = posted.headers.getSetCookie()[0]!.split(";")[0]!;
	let review = new URL(posted.headers.get("Location")!, "https://uptime.test");
	let open = async () => {
		let response = await router.fetch(new Request(review, { headers: { Cookie } }));
		return await response.text();
	};

	return [await open(), await open()];
}

describe("the review page after a zone file is pasted", () => {
	/** One line of a type no monitor tracks, and one that repeats the record above it. */
	const ZONE = [
		"www\t1\tIN\tA\t5.6.7.8",
		"www\t1\tIN\tA\t5.6.7.8",
		"_sip._tcp\t1\tIN\tSRV\t1 1 5060 sip.example.com.",
	].join("\n");

	test.each([
		[
			"a new monitor",
			createDnsMonitor,
			routes.actions.monitor.dns.create,
			() => dnsMonitorBody({ zone_file: ZONE }),
		],
		[
			"a fresh import",
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			(monitorId: string) => ({ monitor_id: monitorId, zone_file: ZONE }),
		],
	] as const)("says once which lines of %s are not watched", async (_name, action, route, body) => {
		let [landed, reloaded] = await pasteAndReview(action, route, body);

		expect(landed).toContain('id="dns-review-unparsed"');
		expect(landed).toContain("_sip._tcp");
		expect(landed).toContain(en.page.dnsMonitorReview.unparsed.reasons.unsupportedType);
		expect(landed).toContain('id="dns-review-duplicates"');
		expect(reloaded).not.toContain("_sip._tcp");
		expect(reloaded).not.toContain('id="dns-review-duplicates"');
	});

	test("reports nothing when every line was read", async () => {
		let [landed] = await pasteAndReview(
			importDnsMonitorZoneFile,
			routes.actions.monitor.dns.importZoneFile,
			(monitorId) => ({ monitor_id: monitorId, zone_file: "www\t1\tIN\tA\t5.6.7.8" }),
		);

		expect(landed).toContain("www.example.com");
		expect(landed).not.toContain('id="dns-review-unparsed"');
		expect(landed).not.toContain('id="dns-review-duplicates"');
	});
});
