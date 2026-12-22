/**
 * Tests for the HTTP monitor create/update/delete/play actions. Not part of either
 * half of the actions-directory test-backfill split (it's neither in this half's list
 * nor the other's) but exists in the tree, so it's covered here too. The `QUEUE` binding
 * is an in-memory queue installed through `cloudflare:workers` and published as `ctx.jobs`,
 * so an on-demand check is asserted on as the message it really enqueued, and `getViewer()` is seeded
 * the same way `ctx.team`/`ctx.membership` are, standing in for the real
 * `auth`/`requireUser`/`requireTeam` middleware.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { QueueMock } from "@sdxc/cloudflare-mocks";
import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";
import type { Route } from "remix/routes";
import type { Session as SessionType } from "remix/session";

import billing from "@sdxc/billing/middleware";
import { createEnv, createQueue } from "@sdxc/cloudflare-mocks";
import { database } from "@sdxc/database-middleware";
import { jobEnqueuer } from "@sdxc/jobs/router";
import { Log } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { renderToStream } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { formData } from "remix/middleware/form-data";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { Session } from "remix/session";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { teamAccess } from "~/app/http/middleware/access";
import i18n from "~/app/http/middleware/i18n";
import { billedEvents, createRevokedSubscription, createTestBilling } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { memberships, monitors, teams } from "~/database/schema";
import routes from "~/routes/web";

/** The message an on-demand HTTP check enqueues. */
interface CheckHttpMessage {
	job: "checkHttp";
	body: { id: string; monitorId: string; scheduledAt: number };
}

/**
 * The queue on-demand checks land on. Module scope because `~/app/initializers/queue` captures
 * `env` on import, so `beforeEach` empties it rather than re-creating it.
 */
let queue: QueueMock<CheckHttpMessage> = createQueue<CheckHttpMessage>();

vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({ QUEUE: queue }),
	waitUntil: (promise: Promise<unknown>) => promise,
}));

/**
 * `@sdxc/validate`'s `validate()` flattens `FormData`, which `f.object()` rejects
 * as invalid — a real, separately-flagged bug in `@sdxc/validate`. This mock
 * forwards the form data unflattened so these tests exercise real branching.
 */
let { default: models } = await import("~/app/http/middleware/models");
let { jobQueue } = await import("~/app/initializers/queue");
let { bindModels } = await import("~/app/test/models");
let { createMonitor, deleteMonitor, playMonitor, updateMonitor } = await import("./monitors");

/**
 * The platform the actions bill against, published on every request below so
 * "this request billed nothing" is asserted against a platform that was there
 * to bill, not one whose absence would have refused the call.
 */
let testBilling = createTestBilling();

beforeEach(() => {
	testBilling = createTestBilling();
	queue.reset();
});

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

/** Middleware that seeds `ctx.team`/`ctx.membership`/auth state, standing in for the real chain. */
/** A session recording the toasts an action flashes, installed only by the tests that read them. */
function createFakeSession() {
	return { flash: vi.fn(() => {}) };
}

function seedTeam(
	team: SelectTeam,
	membership: SelectMembership,
	session?: ReturnType<typeof createFakeSession>,
): Middleware {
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
		if (session) ctx.set(Session, session as unknown as SessionType);
		return teamAccess(ctx, next);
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
	params: Record<string, string>,
	records: Record<string, unknown>[] = [],
	session?: ReturnType<typeof createFakeSession>,
): Promise<Response> {
	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			jobEnqueuer(jobQueue),
			log() as Middleware,
			billing({ provider: () => testBilling }) as Middleware,
			formData() as Middleware,
		],
	});
	router.map(route, {
		middleware: [
			seedTeam(team, membership, session),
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

	/**
	 * Run inside a log the caller can read back; its sink also keeps the record this
	 * request emits out of the console.
	 */
	let requestLog = new Log({ kind: "request", sink: (record) => void records.push(record) });

	return requestLog.run(() => router.fetch(request));
}

describe("createMonitor", () => {
	test("creates a monitor, queues a ping, and redirects to its detail page", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.create,
			createMonitor as RequestHandler<any>,
			"POST",
			{ name: "Homepage", url: "https://example.com" },
		);

		expect(response.status).toBe(303);

		let created = await db.findOne(monitors, { where: { team_id: team.id } });
		expect(created).not.toBeNull();
		expect(created?.name).toBe("Homepage");
		expect(created?.author_id).toBe(membership.subject_id);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.monitors.show.href({ team: team.slug, monitorId: created!.id }),
		);
		expect(queue.sent).toHaveLength(1);
		expect(queue.sent[0]!.body.body.monitorId).toBe(created!.id);
	});

	test("redraws the form with what was typed and the url's issue, creating nothing", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.create,
			createMonitor as RequestHandler<any>,
			"POST",
			{ name: "Homepage", url: "not-a-url", expected_status: "301", location_hint: "weur" },
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain('value="Homepage"');
		expect(body).toContain('value="not-a-url"');
		expect(body).toContain("Enter a full URL, starting with http:// or https://.");
		expect(body).not.toContain("Enter a name, up to 255 characters.");
		expect(body).toMatch(/<option[^>]*value="301"[^>]*selected/);
		expect(body).toMatch(/<option[^>]*value="weur"[^>]*selected/);

		let matching = await db.findMany(monitors, { where: { team_id: team.id } });
		expect(matching).toHaveLength(0);
		expect(queue.sent).toHaveLength(0);
	});
});

describe("updateMonitor", () => {
	test("updates the monitor's fields and redirects to its detail page", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Original",
				url: "https://old.example.com",
			}),
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.update,
			updateMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id, name: "Renamed", url: "https://new.example.com" },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.monitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);

		let updated = await db.findOne(monitors, { where: { id: monitor.id } });
		expect(updated?.name).toBe("Renamed");
		expect(updated?.url).toBe("https://new.example.com");
	});

	test("redraws the edit page with what was typed and the field's issue, saving nothing", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Original",
				url: "https://old.example.com",
			}),
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.update,
			updateMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id, name: "Renamed", url: "not-a-url" },
		);

		expect(response.status).toBe(422);
		let body = await response.text();
		expect(body).toContain('value="Renamed"');
		expect(body).toContain('value="not-a-url"');
		expect(body).toContain("Enter a full URL, starting with http:// or https://.");

		let unchanged = await db.findOne(monitors, { where: { id: monitor.id } });
		expect(unchanged?.name).toBe("Original");
	});

	test("responds 404 to a failed submission for a monitor that isn't the team's", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.update,
			updateMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: generateUUID(), name: "", url: "not-a-url" },
		);

		expect(response.status).toBe(404);
	});

	test("responds 404 for a monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.update,
			updateMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: generateUUID(), name: "Renamed", url: "https://new.example.com" },
		);

		expect(response.status).toBe(404);
	});
});

describe("deleteMonitor", () => {
	test("deletes the monitor and redirects to the HTTP monitors list", async () => {
		let { db, team } = await createFixture();
		/** The router admits only an admin to a delete, so the one deleting here is an admin. */
		let membership = await db.create(
			memberships,
			{ id: generateUUID(), subject_id: "admin-1", team_id: team.id, role: "admin" },
			{ touch: true, returnRow: true },
		);
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "To delete",
				url: "https://example.com",
			}),
		);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.delete,
			deleteMonitor as RequestHandler<any>,
			"DELETE",
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.monitors.index.href({ team: team.slug }),
		);

		expect(await db.findOne(monitors, { where: { id: monitor.id } })).toBeNull();
	});

	test("toasts the deleted monitor by name, in the viewer's language", async () => {
		let { db, team } = await createFixture();
		let membership = await db.create(
			memberships,
			{ id: generateUUID(), subject_id: "admin-1", team_id: team.id, role: "admin" },
			{ touch: true, returnRow: true },
		);
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Checkout API",
				url: "https://example.com",
			}),
		);
		let session = createFakeSession();

		await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.delete,
			deleteMonitor as RequestHandler<any>,
			"DELETE",
			{ monitor_id: monitor.id },
			[],
			session,
		);

		expect(session.flash).toHaveBeenCalledWith("toast", {
			intent: "success",
			message: "Checkout API monitor was deleted.",
		});
	});

	test("responds 404 for a monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.delete,
			deleteMonitor as RequestHandler<any>,
			"DELETE",
			{ monitor_id: generateUUID() },
		);

		expect(response.status).toBe(404);
	});
});

describe("playMonitor", () => {
	test("queues an on-demand check and redirects to the monitor's detail page", async () => {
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

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.monitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);
		expect(queue.sent).toHaveLength(1);
		expect(queue.sent[0]!.body.body.monitorId).toBe(monitor.id);
	});

	/**
	 * The job id is what a check is billed under, so an on-demand id colliding with a scheduled
	 * one (`<monitor>:<minute>`) would make one of the two checks free. The fixture's owner has
	 * no subscription row, which counts as subscribed: the gate fails open.
	 */
	test("queues each check under its own on-demand job id", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = unwrap(
			await bindModels(db).monitors.create({
				team_id: team.id,
				author_id: membership.subject_id,
				name: "Homepage",
				url: "https://example.com",
			}),
		);

		for (let attempt = 0; attempt < 2; attempt++) {
			await send(
				db,
				team,
				membership,
				routes.actions.monitor.http.play,
				playMonitor as RequestHandler<any>,
				"POST",
				{ monitor_id: monitor.id },
			);
		}

		let [first, second] = queue.sent.map((message) => message.body);
		expect(first?.job).toBe("checkHttp");
		expect(first?.body.id.startsWith(`${monitor.id}:manual:`)).toBe(true);
		expect(typeof first?.body.scheduledAt).toBe("number");
		expect(second?.body.id.startsWith(`${monitor.id}:manual:`)).toBe(true);
		expect(first?.body.id).not.toBe(second?.body.id);
	});

	test("queues nothing when the team owner is known to be unsubscribed", async () => {
		let { db, team, membership } = await createFixture();
		await createRevokedSubscription(db, team.owner_id);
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

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(queue.sent).toHaveLength(0);
	});

	test("responds 404 for a monitor that doesn't belong to the team", async () => {
		let { db, team, membership } = await createFixture();

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: generateUUID() },
		);

		expect(response.status).toBe(404);
		expect(queue.sent).toHaveLength(0);
	});
});

/**
 * `playMonitor` only enqueues; the `checkHttp` job bills the check later, keyed on
 * the job id. Billing here too would double-charge, or bill a message the job
 * may legitimately drop — so this pins that the request ingests nothing.
 */
describe("playMonitor billing", () => {
	test("bills nothing at enqueue, leaving the check the job performs to bill itself", async () => {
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

		await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id },
		);

		expect(queue.sent).toHaveLength(1);
		expect(queue.sent[0]!.body.body.monitorId).toBe(monitor.id);
		expect(await billedEvents(testBilling)).toHaveLength(0);
	});

	test("bills nothing when the owner is unsubscribed and no check is queued", async () => {
		let { db, team, membership } = await createFixture();
		await createRevokedSubscription(db, team.owner_id);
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

		await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id },
		);

		expect(queue.sent).toHaveLength(0);
		expect(await billedEvents(testBilling)).toHaveLength(0);
	});
});

/**
 * The JSON branch a hydrated page takes: since the check is enqueued, not run,
 * the only thing this request can report is the baseline to compare a later
 * poll against, and a flash would otherwise queue for an unrelated navigation.
 */
describe("playMonitor for a caller asking for JSON", () => {
	/** Sends the play action with an explicit JSON `Accept`, the way the hydrated button does. */
	async function sendJson(
		db: Database,
		team: SelectTeam,
		membership: SelectMembership,
		monitorId: string,
	): Promise<Response> {
		let router = createRouter({
			middleware: [
				asyncContext(),
				database(db),
				models(),
				jobEnqueuer(jobQueue),
				formData() as Middleware,
			],
		});
		router.map(routes.actions.monitor.http.play, {
			middleware: [seedTeam(team, membership)],
			handler: playMonitor as RequestHandler<any>,
		});

		let request = new Request(
			new URL(routes.actions.monitor.http.play.href({ team: team.slug }), "https://uptime.test"),
			{
				method: "POST",
				headers: {
					"content-type": "application/x-www-form-urlencoded",
					accept: "application/json",
				},
				body: new URLSearchParams({ monitor_id: monitorId }).toString(),
			},
		);

		return router.fetch(request);
	}

	/** Creates one monitor for `team`, optionally with a check outcome already cached on it. */
	async function createMonitorRow(
		db: Database,
		team: SelectTeam,
		membership: SelectMembership,
		changes: Record<string, unknown> = {},
	) {
		return unwrap(
			await bindModels(db).monitors.create({
				id: generateUUID(),
				team_id: team.id,
				author_id: membership.subject_id,
				enabled_at: Date.now(),
				name: "Homepage",
				url: "https://example.com",
				...changes,
			}),
		);
	}

	test("queues the check and reports the pre-run status instead of redirecting", async () => {
		let { db, team, membership } = await createFixture();
		let checkedAt = Date.now();
		let monitor = await createMonitorRow(db, team, membership, {
			last_status: "up",
			last_checked_at: checkedAt,
		});

		let response = await sendJson(db, team, membership, monitor.id);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ queued: true, status: "up", checkedAt });
		expect(queue.sent).toHaveLength(1);
		expect(queue.sent[0]!.body.body.monitorId).toBe(monitor.id);
	});

	test("reports that nothing was queued when the team owner is known to be unsubscribed", async () => {
		let { db, team, membership } = await createFixture();
		await createRevokedSubscription(db, team.owner_id);
		let monitor = await createMonitorRow(db, team, membership);

		let response = await sendJson(db, team, membership, monitor.id);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ queued: false, status: null, checkedAt: null });
		expect(queue.sent).toHaveLength(0);
	});

	/**
	 * The regression that matters most here: every caller that does not ask for JSON — the
	 * no-JS form post included — must keep getting the redirect it has always got.
	 */
	test("still redirects a caller that did not ask for JSON", async () => {
		let { db, team, membership } = await createFixture();
		let monitor = await createMonitorRow(db, team, membership);

		let response = await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.play,
			playMonitor as RequestHandler<any>,
			"POST",
			{ monitor_id: monitor.id },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(
			routes.app.team.monitors.show.href({ team: team.slug, monitorId: monitor.id }),
		);
	});
});

/**
 * The `funnel.second_monitor_created` event — the activation step. The first monitor can be
 * the one a sign-in converted or the one somebody made to see whether the product works; the
 * second is somebody who decided to keep using it, so the boundary is what these tests pin.
 */
describe("createMonitor funnel event", () => {
	/** Every activation note the requests' records carry. */
	function funnelEvents(records: Record<string, unknown>[]) {
		return records
			.flatMap((record) => (record.notes ?? []) as Record<string, unknown>[])
			.filter((note) => note.name === "funnel.second_monitor_created");
	}

	/** Creates one monitor through the real action, collecting the record it emitted. */
	async function create(
		db: Database,
		team: SelectTeam,
		membership: SelectMembership,
		name: string,
		url: string,
		records?: Record<string, unknown>[],
	) {
		return await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.create,
			createMonitor as RequestHandler<any>,
			"POST",
			{ name, url },
			records,
		);
	}

	test("stays silent on a team's first monitor", async () => {
		let { db, team, membership } = await createFixture();
		let records: Record<string, unknown>[] = [];

		await create(db, team, membership, "First", "https://one.example.com", records);

		expect(funnelEvents(records)).toHaveLength(0);
	});

	test("fires on the second, with the team, the author and the count", async () => {
		let { db, team, membership } = await createFixture();
		let records: Record<string, unknown>[] = [];

		await create(db, team, membership, "First", "https://one.example.com", records);
		await create(db, team, membership, "Second", "https://two.example.com", records);

		expect(funnelEvents(records)).toHaveLength(1);
		expect(funnelEvents(records)[0]).toMatchObject({
			teamId: team.id,
			authorId: membership.subject_id,
			monitorType: "http",
			monitorCount: 2,
		});
	});

	test("fires once per team however many monitors follow", async () => {
		let { db, team, membership } = await createFixture();
		let records: Record<string, unknown>[] = [];

		await create(db, team, membership, "First", "https://one.example.com", records);
		await create(db, team, membership, "Second", "https://two.example.com", records);
		await create(db, team, membership, "Third", "https://three.example.com", records);
		await create(db, team, membership, "Fourth", "https://four.example.com", records);

		expect(funnelEvents(records)).toHaveLength(1);
	});

	test("names no monitored URL", async () => {
		let { db, team, membership } = await createFixture();
		let records: Record<string, unknown>[] = [];

		await create(db, team, membership, "First", "https://one.example.com", records);
		await create(db, team, membership, "Second", "https://private.example.com/admin", records);

		let [event] = funnelEvents(records);
		expect(event).toBeDefined();
		for (let value of Object.values(event ?? {})) {
			if (typeof value !== "string") continue;
			expect(value).not.toContain("private.example.com");
		}
	});

	test("a rejected submission created nothing, so nothing activates", async () => {
		let { db, team, membership } = await createFixture();
		let records: Record<string, unknown>[] = [];

		await create(db, team, membership, "First", "https://one.example.com", records);
		await create(db, team, membership, "Second", "not-a-url", records);

		expect(funnelEvents(records)).toHaveLength(0);
	});
});

/** The note that makes the new monitor's page celebrate its first check, which only a first one earns. */
describe("createMonitor first-monitor flash", () => {
	/** Creates a monitor through the real action and answers the id it flashed as a first, if any. */
	async function flashedBy(
		db: Database,
		team: SelectTeam,
		membership: SelectMembership,
		name: string,
	): Promise<unknown> {
		let session = createFakeSession();
		await send(
			db,
			team,
			membership,
			routes.actions.monitor.http.create,
			createMonitor as RequestHandler<any>,
			"POST",
			{ name, url: "https://example.com" },
			[],
			session,
		);
		let calls = session.flash.mock.calls as unknown as [string, unknown][];
		return calls.find(([key]) => key === "firstMonitor")?.[1];
	}

	test("names the monitor when it is the team's only one and its check was queued", async () => {
		let { db, team, membership } = await createFixture();

		let flashed = await flashedBy(db, team, membership, "First");

		let created = await db.findOne(monitors, { where: { team_id: team.id } });
		expect(created).not.toBeNull();
		expect(flashed).toBe(created!.id);
	});

	test("stays quiet for a team that already had a monitor", async () => {
		let { db, team, membership } = await createFixture();
		await flashedBy(db, team, membership, "First");

		expect(await flashedBy(db, team, membership, "Second")).toBeUndefined();
	});

	test("counts only this team's monitors", async () => {
		let { db, team, membership } = await createFixture();
		let other = await db.create(
			teams,
			{ id: generateUUID(), owner_id: "owner-2", name: "Other", slug: "other", logo: null },
			{ touch: true, returnRow: true },
		);
		await flashedBy(db, other, membership, "Theirs");

		expect(await flashedBy(db, team, membership, "Ours")).toBeDefined();
	});

	test("stays quiet when the subscription ended, since no check was queued", async () => {
		let { db, team, membership } = await createFixture();
		await createRevokedSubscription(db, team.owner_id);

		expect(await flashedBy(db, team, membership, "First")).toBeUndefined();
		expect(queue.sent).toHaveLength(0);
	});
});
