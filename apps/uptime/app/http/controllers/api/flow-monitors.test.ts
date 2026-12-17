/**
 * Tests `/api/v1/flow-monitors`: list/create/get/update/delete and check history, gated by a
 * real `requireApiKey` bearer-token check.
 *
 * The two rules worth a test each are the ones a script could otherwise walk around: an
 * interval off the priced list is refused rather than rounded, and a source reaching a host no
 * verified domain covers is refused before storage. `source` is asserted absent from every
 * response, since a spec signs in with real credentials.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { database } from "@sdxc/database-middleware";
import { unwrap } from "@sdxc/result";
import { TypeID } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v4";
import { asyncContext } from "remix/middleware/async-context";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import type { ApiKeyScope, InsertFlowMonitorResult, SelectTeam } from "~/database/schema";

import models from "~/app/http/middleware/models";
import { encodeId } from "~/app/services/typed-id";
import { createActiveSubscription } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { markInFlight } from "~/app/test/idempotency";
import { bindModels } from "~/app/test/models";
import { checkConformance } from "~/app/test/openapi";
import { parseLink } from "~/app/test/paging";
import { expectProblem } from "~/app/test/problem";
import { flowMonitorResults, flowMonitors, teamDomains, teams } from "~/database/schema";
import { flowMonitorsRoutes } from "~/routes/api-groups";
import routes from "~/routes/web";

/** Checks every exchange against the API document; see `checkConformance`. */
const CONFORMANCE = checkConformance(flowMonitorsRoutes);

const DOMAIN = "example.test";
const ORIGIN = `https://app.${DOMAIN}`;

/** The password a login flow writes into its spec, and the reason `source` never comes back. */
const SPEC_PASSWORD = "hunter2-in-the-spec";

let { default: flowMonitorsController } = await import("./flow-monitors");

type Db = ReturnType<typeof createTestDatabase>["db"];

/** A flow whose only host a verified domain covers, carrying a credential in its body. */
function validSource(): string {
	return [
		"use http",
		'test "a member can sign in" {',
		"\twhen {",
		`\t\tlet response = http.post "${ORIGIN}/login" { password: "${SPEC_PASSWORD}" }`,
		"\t}",
		"}",
	].join("\n");
}

/** A flow reaching somewhere this team has not proved it owns. */
function unverifiedSource(): string {
	return [
		"use http",
		'test "reaches elsewhere" {',
		"\twhen {",
		'\t\tlet response = http.get "https://victim.invalid.test/login"',
		"\t}",
		"}",
	].join("\n");
}

async function createTeamRow(db: Db, options: { verified?: boolean } = {}): Promise<SelectTeam> {
	let team = await db.create(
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

	if (options.verified !== false) {
		await db.create(
			teamDomains,
			{ id: generateUUID(), team_id: team.id, hostname: DOMAIN, verified_at: Date.now() },
			{ touch: true, returnRow: true },
		);
	}

	return team;
}

async function createApiKey(db: Db, teamId: string, scopes: ApiKeyScope[]): Promise<string> {
	let { key } = unwrap(
		await bindModels(db).apiKeys.issue(teamId, { name: "test", scopes, expires_at: null }),
	);
	return key;
}

/**
 * Writes a check-result row with the caller's own `checked_at`, so a test that asserts an
 * order gets one: the recorded path stamps the current millisecond, and two checks written
 * back to back can share it.
 */
async function createResultRow(
	db: Db,
	monitorId: string,
	values: Partial<InsertFlowMonitorResult> & { checked_at: number },
) {
	return await db.create(
		flowMonitorResults,
		{
			id: generateUUID(),
			flow_monitor_id: monitorId,
			status: "up",
			tests_total: 1,
			tests_passed: 1,
			tests_failed: 0,
			requests_made: 1,
			failed_test: null,
			failed_at_line: null,
			failure_detail: null,
			duration_ms: 100,
			error_message: null,
			...values,
		},
		{ touch: true, returnRow: true },
	);
}

async function dispatch(
	db: Db,
	request: {
		method: string;
		path: string;
		key?: string;
		body?: Record<string, unknown>;
		headers?: Record<string, string>;
	},
) {
	let router = createRouter({
		middleware: [CONFORMANCE, asyncContext(), database(db), models()],
	});
	router.map(flowMonitorsRoutes, flowMonitorsController);

	let headers: Record<string, string> = {
		"content-type": "application/json",
		...request.headers,
	};
	if (request.key !== undefined) headers.Authorization = `Bearer ${request.key}`;

	let httpRequest = new Request(`https://uptime.test${request.path}`, {
		method: request.method,
		headers,
		body: request.body === undefined ? undefined : JSON.stringify(request.body),
	});

	return router.fetch(httpRequest);
}

describe("GET /api/v1/flow-monitors", () => {
	test("lists only the calling team's flow monitors", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Mine",
				source: validSource(),
			}),
		);
		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.index.href(),
			key,
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as { data: { flowMonitors: { name: string }[] } };
		expect(body.data.flowMonitors).toHaveLength(1);
		expect(body.data.flowMonitors[0]?.name).toBe("Mine");
	});

	test("serves one page and a cursor that walks to the next", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "First",
				source: validSource(),
			}),
		);
		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Second",
				source: validSource(),
			}),
		);

		let path = routes.api.v1.flowMonitors.index.href();
		let response = await dispatch(db, { method: "GET", path: `${path}?perPage=1`, key });

		expect(response.status).toBe(200);
		let body = (await response.json()) as { data: { flowMonitors: { name: string }[] } };
		expect(body.data.flowMonitors).toHaveLength(1);

		// Navigation rides in the headers now, so following the feed means following `Link`.
		let next = parseLink(response.headers.get("Link"));
		expect(next).not.toBeNull();

		let second = await dispatch(db, { method: "GET", path: next as string, key });
		expect(second.status).toBe(200);
		let secondBody = (await second.json()) as { data: { flowMonitors: { name: string }[] } };
		expect(secondBody.data.flowMonitors).toHaveLength(1);
		// The second page is a different row, which is the whole point of seeking.
		expect(secondBody.data.flowMonitors[0]?.name).not.toBe(body.data.flowMonitors[0]?.name);
	});

	test("rejects a malformed cursor as a bad request", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		let path = routes.api.v1.flowMonitors.index.href();
		let response = await dispatch(db, { method: "GET", path: `${path}?cursor=not-a-cursor`, key });

		expect(response.status).toBe(400);
		await expectProblem(response, "badRequest");
	});

	test("omits the spec source, which carries the flow's credentials", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.index.href(),
			key,
		});

		let text = await response.text();
		expect(text).not.toContain(SPEC_PASSWORD);
		expect(text).not.toContain("source");
	});

	test("returns 401 when the Authorization header is missing", async () => {
		let { db } = createTestDatabase();
		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.index.href(),
		});
		expect(response.status).toBe(401);
	});

	test("returns 401 when the Authorization header is garbage", async () => {
		let { db } = createTestDatabase();
		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.index.href(),
			key: "not-a-real-key",
		});
		expect(response.status).toBe(401);
	});

	test("returns 403 when the key lacks the read scope", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.index.href(),
			key,
		});
		expect(response.status).toBe(403);
	});
});

describe("POST /api/v1/flow-monitors", () => {
	test("creates a flow monitor and returns 201 with the stored row", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Sign in", source: validSource(), intervalSeconds: 900 },
		});

		expect(response.status).toBe(201);
		let body = (await response.json()) as {
			data: { flowMonitor: { id: string; name: string; intervalSeconds: number } };
		};
		expect(body.data.flowMonitor.name).toBe("Sign in");
		expect(body.data.flowMonitor.intervalSeconds).toBe(900);

		let stored = await db.findOne(flowMonitors, {
			where: { id: TypeID.fromString(body.data.flowMonitor.id, "flow").toUUID() },
		});
		expect(stored?.source).toContain(SPEC_PASSWORD);
	});

	test("never echoes the source it was just handed", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Sign in", source: validSource() },
		});

		expect(await response.text()).not.toContain(SPEC_PASSWORD);
	});

	test("defaults an omitted interval to an hour, enabled", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Sign in", source: validSource() },
		});

		let body = (await response.json()) as {
			data: { flowMonitor: { intervalSeconds: number; isEnabled: boolean } };
		};
		expect(body.data.flowMonitor.intervalSeconds).toBe(3600);
		expect(body.data.flowMonitor.isEnabled).toBeTruthy();
	});

	/**
	 * Every value off the priced list is refused rather than rounded to the nearest one, since
	 * an interval is a commercial term: 60 is what a caller used to a per-minute HTTP monitor
	 * would reach for first, and silently getting 900 would be discovered in a latency chart.
	 */
	test("refuses an interval that is not on the priced list", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Too often", source: validSource(), intervalSeconds: 60 },
		});

		expect(response.status).toBe(400);
		let body = await expectProblem(response, "validationError");
		expect(body.extensions.errors).toEqual([
			{
				pointer: "/intervalSeconds",
				code: "invalid",
				message: "Expected one of: 900, 1800, 3600, 10800, 21600, 43200, 86400",
			},
		]);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	test("accepts every interval on the priced list", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		for (let seconds of [900, 1800, 3600, 10_800, 21_600, 43_200, 86_400]) {
			let response = await dispatch(db, {
				method: "POST",
				path: routes.api.v1.flowMonitors.create.href(),
				key,
				body: { name: `Every ${seconds}s`, source: validSource(), intervalSeconds: seconds },
			});
			expect(response.status).toBe(201);
		}
	});

	/**
	 * The gate the dashboard form applies, applied identically here: both call
	 * `inspectFlowSource`, so a key cannot create the monitor a person was refused.
	 */
	test("refuses a source reaching a host no verified domain covers, and stores nothing", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Somebody else's site", source: unverifiedSource() },
		});

		expect(response.status).toBe(400);
		let body = await expectProblem(response, "validationError");
		expect(body.extensions.errors.map((issue) => issue.pointer)).toEqual(["/source"]);
		expect(body.detail).toBe(
			"This flow reaches victim.invalid.test, which no verified domain on this team covers. A flow monitor can only drive a domain the team has verified.",
		);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	test("refuses a source naming no host at all", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: {
				name: "Asserts on nothing",
				source: ['test "asserts on nothing" {', "\tthen {", "\t\texpect true", "\t}", "}"].join(
					"\n",
				),
			},
		});

		expect(response.status).toBe(400);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	/** A team with nothing verified reaches nowhere, which is the same refusal as a wrong host. */
	test("refuses every source when the team has verified no domain", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { verified: false });
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Sign in", source: validSource() },
		});

		expect(response.status).toBe(400);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	test("refuses a source that will not parse", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Broken", source: 'test "unclosed" {' },
		});

		expect(response.status).toBe(400);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	test("refuses a source over the length cap", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Enormous", source: "x".repeat(20_001) },
		});

		expect(response.status).toBe(400);
		expect(await db.findOne(flowMonitors, { where: { team_id: team.id } })).toBeNull();
	});

	test("returns 400 for a blank name", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "", source: validSource() },
		});

		expect(response.status).toBe(400);
	});

	test("returns 401 when the Authorization header is missing", async () => {
		let { db } = createTestDatabase();
		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			body: { name: "Sign in", source: validSource() },
		});
		expect(response.status).toBe(401);
	});

	test("returns 403 when the key lacks the write scope", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "Sign in", source: validSource() },
		});
		expect(response.status).toBe(403);
	});
});

describe("GET /api/v1/flow-monitors/:flowMonitorId", () => {
	test("returns a single flow monitor without its source", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.show.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
		});

		expect(response.status).toBe(200);
		let text = await response.text();
		expect(text).not.toContain(SPEC_PASSWORD);
		let body = JSON.parse(text) as { data: { flowMonitor: { name: string; lastStatus: null } } };
		expect(body.data.flowMonitor.name).toBe("Sign in");
		expect(body.data.flowMonitor.lastStatus).toBeNull();
	});

	test("returns 404 for a monitor belonging to another team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.show.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
		});

		expect(response.status).toBe(404);
		await expectProblem(response, "notFound");
	});
});

describe("PUT /api/v1/flow-monitors/:flowMonitorId", () => {
	test("updates only the fields it was sent", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "PUT",
			path: routes.api.v1.flowMonitors.update.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
			body: { name: "Sign in and read profile", intervalSeconds: 21_600 },
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as {
			data: { flowMonitor: { name: string; intervalSeconds: number } };
		};
		expect(body.data.flowMonitor.name).toBe("Sign in and read profile");
		expect(body.data.flowMonitor.intervalSeconds).toBe(21_600);

		let stored = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(stored?.source).toBe(validSource());
	});

	/** Same rule, same message, on the edit path: a monitor cannot be walked onto a new host. */
	test("refuses a replacement source reaching an unverified host, leaving the old one stored", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "PUT",
			path: routes.api.v1.flowMonitors.update.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
			body: { source: unverifiedSource() },
		});

		expect(response.status).toBe(400);
		let stored = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(stored?.source).toBe(validSource());
	});

	test("refuses an interval that is not on the priced list", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "PUT",
			path: routes.api.v1.flowMonitors.update.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
			body: { intervalSeconds: 120 },
		});

		expect(response.status).toBe(400);
		let stored = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(stored?.interval_seconds).toBe(3600);
	});

	test("returns 404 for a monitor belonging to another team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "PUT",
			path: routes.api.v1.flowMonitors.update.href({ flowMonitorId: encodeId("flow", monitor.id) }),
			key,
			body: { name: "Mine now" },
		});

		expect(response.status).toBe(404);
	});
});

describe("DELETE /api/v1/flow-monitors/:flowMonitorId", () => {
	test("deletes the monitor and its check history", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:delete"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);
		await bindModels(db).flowMonitors.recordCheckResult(
			monitor.id,
			{
				status: "up",
				testsTotal: 1,
				testsPassed: 1,
				testsFailed: 0,
				requestsMade: 1,
				usedBrowser: false,
				failedTest: null,
				failedAtLine: null,
				failureDetail: null,
				durationMs: 120,
				errorMessage: null,
				traceJson: null,
			},
			{ teamId: team.id },
		);

		let response = await dispatch(db, {
			method: "DELETE",
			path: routes.api.v1.flowMonitors.destroy.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as { data: { deleted: boolean } };
		expect(body.data.deleted).toBeTruthy();

		expect(await db.findOne(flowMonitors, { where: { id: monitor.id } })).toBeNull();
		expect(
			await db.findMany(flowMonitorResults, { where: { flow_monitor_id: monitor.id } }),
		).toHaveLength(0);
	});

	test("returns 404 for a monitor belonging to another team, leaving it alone", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:delete"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "DELETE",
			path: routes.api.v1.flowMonitors.destroy.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
		});

		expect(response.status).toBe(404);
		expect(await db.findOne(flowMonitors, { where: { id: monitor.id } })).not.toBeNull();
	});

	test("returns 403 for a key lacking flow-monitors:delete, leaving the monitor alone", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Ours",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "DELETE",
			path: routes.api.v1.flowMonitors.destroy.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
		});

		expect(response.status).toBe(403);
		expect(response.headers.get("WWW-Authenticate")).toContain("flow-monitors:delete");
		expect(await db.findOne(flowMonitors, { where: { id: monitor.id } })).not.toBeNull();
	});
});

describe("GET /api/v1/flow-monitors/:flowMonitorId/results", () => {
	test("returns the counters and the assertion that broke, newest first", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		await createResultRow(db, monitor.id, {
			status: "up",
			tests_total: 2,
			tests_passed: 2,
			tests_failed: 0,
			requests_made: 3,
			duration_ms: 640,
			checked_at: 1_000,
		});
		await createResultRow(db, monitor.id, {
			status: "down",
			tests_total: 2,
			tests_passed: 1,
			tests_failed: 1,
			requests_made: 2,
			failed_test: "a member can sign in",
			failed_at_line: 4,
			failure_detail: "expected 200, got 500",
			duration_ms: 812,
			checked_at: 2_000,
		});

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.results.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as {
			data: {
				results: {
					status: string;
					testsPassed: number;
					testsTotal: number;
					requestsMade: number;
					failedTest: string | null;
					failedAtLine: number | null;
					failureDetail: string | null;
					durationMs: number | null;
				}[];
			};
		};

		expect(body.data.results).toHaveLength(2);
		expect(body.data.results[0]).toMatchObject({
			status: "down",
			testsPassed: 1,
			testsTotal: 2,
			requestsMade: 2,
			failedTest: "a member can sign in",
			failedAtLine: 4,
			failureDetail: "expected 200, got 500",
			durationMs: 812,
		});
	});

	test("serves one page and a cursor that walks to the next", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		await createResultRow(db, monitor.id, { status: "up", checked_at: 1_000 });
		await createResultRow(db, monitor.id, { status: "down", checked_at: 2_000 });

		let path = routes.api.v1.flowMonitors.results.href({
			flowMonitorId: encodeId("flow", monitor.id),
		});
		let response = await dispatch(db, { method: "GET", path: `${path}?perPage=1`, key });

		expect(response.status).toBe(200);
		let body = (await response.json()) as { data: { results: { status: string }[] } };
		expect(body.data.results).toHaveLength(1);

		// Navigation rides in the headers now, so following the feed means following `Link`.
		let next = parseLink(response.headers.get("Link"));
		expect(next).not.toBeNull();

		let second = await dispatch(db, { method: "GET", path: next as string, key });
		expect(second.status).toBe(200);
		let secondBody = (await second.json()) as { data: { results: { status: string }[] } };
		expect(secondBody.data.results).toHaveLength(1);
		// The second page is a different row, which is the whole point of seeking.
		expect(secondBody.data.results[0]?.status).not.toBe(body.data.results[0]?.status);
	});

	test("rejects a malformed cursor as a bad request", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		let path = routes.api.v1.flowMonitors.results.href({
			flowMonitorId: encodeId("flow", monitor.id),
		});
		let response = await dispatch(db, { method: "GET", path: `${path}?cursor=not-a-cursor`, key });

		expect(response.status).toBe(400);
		await expectProblem(response, "badRequest");
	});

	test("returns 404 for a monitor belonging to another team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: routes.api.v1.flowMonitors.results.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
		});

		expect(response.status).toBe(404);
	});
});

describe("GET /api/v1/flow-monitors total", () => {
	test("counts every flow monitor on the team, not just the page", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);

		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "One",
				source: validSource(),
			}),
		);
		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Two",
				source: validSource(),
			}),
		);
		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Three",
				source: validSource(),
			}),
		);
		// A monitor the key cannot see must not reach the total either.
		unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method: "GET",
			path: `${routes.api.v1.flowMonitors.index.href()}?perPage=1`,
			key,
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as {
			data: { flowMonitors: unknown[] };
			meta: { pagination: { total: number } };
		};
		expect(body.data.flowMonitors).toHaveLength(1);
		expect(body.meta.pagination.total).toBe(3);
	});

	test("leaves the result history without a total, since counting it is unbounded", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Sign in",
				source: validSource(),
			}),
		);

		await createResultRow(db, monitor.id, { checked_at: 1_000 });
		await createResultRow(db, monitor.id, { checked_at: 2_000 });

		let response = await dispatch(db, {
			method: "GET",
			path: `${routes.api.v1.flowMonitors.results.href({
				flowMonitorId: encodeId("flow", monitor.id),
			})}?perPage=1`,
			key,
		});

		expect(response.status).toBe(200);
		let body = (await response.json()) as { meta: { pagination: Record<string, unknown> } };
		expect(body.meta.pagination).not.toHaveProperty("total");
	});
});

describe("POST /api/v1/flow-monitors with an Idempotency-Key", () => {
	test("a retry with the same key replays the first response and creates one monitor", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let body = { name: "Login", source: validSource() };
		let headers = { "Idempotency-Key": '"replay"' };

		let first = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body,
			headers,
		});
		let retry = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body,
			headers,
		});

		expect(first.status).toBe(201);
		expect(retry.status).toBe(201);
		expect(await retry.json()).toEqual(await first.json());
		expect(await db.count(flowMonitors, { where: { team_id: team.id } })).toBe(1);
	});

	test("a retry while the first request runs answers idempotency-key-in-use", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let body = { name: "Login", source: validSource() };
		let headers = { "Idempotency-Key": '"in-flight"' };
		let path = routes.api.v1.flowMonitors.create.href();

		await dispatch(db, { method: "POST", path, key, body, headers });
		await markInFlight(db);
		let response = await dispatch(db, { method: "POST", path, key, body, headers });

		expect(response.status).toBe(409);
		await expectProblem(response, "idempotencyKeyInUse");
		expect(await db.count(flowMonitors, { where: { team_id: team.id } })).toBe(1);
	});

	test("reusing a key for a different body answers idempotency-key-reused", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let headers = { "Idempotency-Key": '"reuse"' };
		let path = routes.api.v1.flowMonitors.create.href();

		await dispatch(db, {
			method: "POST",
			path,
			key,
			body: { name: "A", source: validSource() },
			headers,
		});
		let response = await dispatch(db, {
			method: "POST",
			path,
			key,
			body: { name: "B", source: validSource() },
			headers,
		});

		expect(response.status).toBe(422);
		await expectProblem(response, "idempotencyKeyReused");
		expect(await db.count(flowMonitors, { where: { team_id: team.id } })).toBe(1);
	});

	test("an unquoted key answers idempotency-key-invalid and creates nothing", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);

		let response = await dispatch(db, {
			method: "POST",
			path: routes.api.v1.flowMonitors.create.href(),
			key,
			body: { name: "A", source: validSource() },
			headers: { "Idempotency-Key": "unquoted" },
		});

		expect(response.status).toBe(400);
		await expectProblem(response, "idempotencyKeyInvalid");
		expect(await db.count(flowMonitors, { where: { team_id: team.id } })).toBe(0);
	});
});

describe("one flow monitor's routes", () => {
	/** Every item route, with its method and the scope it requires. */
	let itemRoutes = [
		["GET", "show", "flow-monitors:read"],
		["PUT", "update", "flow-monitors:write"],
		["DELETE", "destroy", "flow-monitors:delete"],
		["GET", "results", "flow-monitors:read"],
	] as const;

	test.each(itemRoutes)("%s %s answers 401 without an API key", async (method, leaf) => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, {
			method,
			path: routes.api.v1.flowMonitors[leaf].href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			body: method === "PUT" ? { name: "Renamed" } : undefined,
		});

		expect(response.status).toBe(401);
		await expectProblem(response, "unauthorized");
	});

	test.each(itemRoutes)(
		"%s %s answers 403 for a key without its scope",
		async (method, leaf, scope) => {
			let { db } = createTestDatabase();
			let team = await createTeamRow(db);
			let otherScope: ApiKeyScope =
				scope === "flow-monitors:read" ? "flow-monitors:write" : "flow-monitors:read";
			let key = await createApiKey(db, team.id, [otherScope]);
			let monitor = unwrap(
				await bindModels(db).flowMonitors.create({
					team_id: team.id,
					name: "Login",
					source: validSource(),
				}),
			);

			let response = await dispatch(db, {
				method,
				path: routes.api.v1.flowMonitors[leaf].href({
					flowMonitorId: encodeId("flow", monitor.id),
				}),
				key,
				body: method === "PUT" ? { name: "Renamed" } : undefined,
			});

			expect(response.status).toBe(403);
			await expectProblem(response, "forbidden");
		},
	);

	test.each(itemRoutes)(
		"%s %s answers validation-error for a raw UUID",
		async (method, leaf, scope) => {
			let { db } = createTestDatabase();
			let team = await createTeamRow(db);
			let key = await createApiKey(db, team.id, [scope]);
			let monitor = unwrap(
				await bindModels(db).flowMonitors.create({
					team_id: team.id,
					name: "Login",
					source: validSource(),
				}),
			);

			let response = await dispatch(db, {
				method,
				path: routes.api.v1.flowMonitors[leaf].href({ flowMonitorId: monitor.id }),
				key,
				body: method === "PUT" ? { name: "Renamed" } : undefined,
			});

			expect(response.status).toBe(400);
			await expectProblem(response, "validationError");
		},
	);
});

describe("PATCH /api/v1/flow-monitors/:flowMonitorId", () => {
	/** A merge patch request, sent as `application/merge-patch+json` unless told otherwise. */
	function mergePatch(
		monitorId: string,
		body: Record<string, unknown>,
		options: { key?: string; contentType?: string } = {},
	) {
		return {
			method: "PATCH",
			path: routes.api.v1.flowMonitors.patch.href({
				flowMonitorId: encodeId("flow", monitorId),
			}),
			key: options.key,
			body,
			headers: { "content-type": options.contentType ?? "application/merge-patch+json" },
		};
	}

	test("changes only the members the patch names, keeping the stored source", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
				interval_seconds: 900,
			}),
		);

		let response = await dispatch(db, mergePatch(monitor.id, { name: "Patched" }, { key }));

		expect(response.status).toBe(200);
		let updated = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(updated?.name).toBe("Patched");
		expect(updated?.interval_seconds).toBe(900);
		expect(updated?.source).toBe(validSource());
	});

	test("null resets the interval and isEnabled to their defaults", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
				interval_seconds: 900,
				is_enabled: false,
			}),
		);

		let response = await dispatch(
			db,
			mergePatch(monitor.id, { intervalSeconds: null, isEnabled: null }, { key }),
		);

		expect(response.status).toBe(200);
		let updated = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(updated?.interval_seconds).toBe(3600);
		expect(updated?.is_enabled).toBe(true);
	});

	test("null on the source answers validation-error at its pointer", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);

		let response = await dispatch(db, mergePatch(monitor.id, { source: null }, { key }));

		expect(response.status).toBe(400);
		let problem = await expectProblem(response, "validationError");
		expect(problem.extensions.errors.map((issue) => issue.pointer)).toEqual(["/source"]);
	});

	test("refuses a replacement source reaching an unverified host", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);

		let response = await dispatch(
			db,
			mergePatch(monitor.id, { source: unverifiedSource() }, { key }),
		);

		expect(response.status).toBe(400);
		await expectProblem(response, "validationError");
		let stored = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(stored?.source).toBe(validSource());
	});

	test("accepts application/json as a merge patch", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);

		let response = await dispatch(
			db,
			mergePatch(monitor.id, { isEnabled: false }, { key, contentType: "application/json" }),
		);

		expect(response.status).toBe(200);
		let updated = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(updated?.is_enabled).toBe(false);
	});

	test("answers unsupported-media-type with Accept-Patch for any other body", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);

		let response = await dispatch(
			db,
			mergePatch(monitor.id, { name: "x" }, { key, contentType: "text/plain" }),
		);

		expect(response.status).toBe(415);
		expect(response.headers.get("Accept-Patch")).toBe("application/merge-patch+json");
		await expectProblem(response, "unsupportedMediaType");
	});

	test("PUT keeps refusing null and rescheduling on a re-sent isEnabled: true", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await createActiveSubscription(db, team.owner_id);
		let key = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let monitor = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Login",
				source: validSource(),
			}),
		);
		let later = Date.now() + 86_400_000;
		await db.update(flowMonitors, monitor.id, { next_due_at: later });
		let put = (body: Record<string, unknown>) => ({
			method: "PUT",
			path: routes.api.v1.flowMonitors.update.href({
				flowMonitorId: encodeId("flow", monitor.id),
			}),
			key,
			body,
		});

		let refused = await dispatch(db, put({ intervalSeconds: null }));
		let resent = await dispatch(db, put({ isEnabled: true }));

		expect(refused.status).toBe(400);
		expect(resent.status).toBe(200);
		let updated = await db.findOne(flowMonitors, { where: { id: monitor.id } });
		expect(updated?.next_due_at).toBeLessThan(later);
	});

	test("404s for another team's monitor, 401 without a key, 403 without flow-monitors:write", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		let otherTeam = await createTeamRow(db);
		let writer = await createApiKey(db, team.id, ["flow-monitors:write"]);
		let reader = await createApiKey(db, team.id, ["flow-monitors:read"]);
		let foreign = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: otherTeam.id,
				name: "Theirs",
				source: validSource(),
			}),
		);
		let own = unwrap(
			await bindModels(db).flowMonitors.create({
				team_id: team.id,
				name: "Mine",
				source: validSource(),
			}),
		);

		let notFound = await dispatch(db, mergePatch(foreign.id, { name: "x" }, { key: writer }));
		let unauthorized = await dispatch(db, mergePatch(own.id, { name: "x" }));
		let forbidden = await dispatch(db, mergePatch(own.id, { name: "x" }, { key: reader }));

		expect([notFound.status, unauthorized.status, forbidden.status]).toEqual([404, 401, 403]);
	});
});
