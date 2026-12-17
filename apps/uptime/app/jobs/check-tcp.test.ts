/**
 * Tests the `checkTcp` job: which due monitors a run claims, the result each check records,
 * the `notify` message an alert-worthy transition enqueues, a sweep that outlives one
 * monitor's failure, and per-check analytics and billing. `checkTcpConnection` is mocked
 * since raw TCP needs `cloudflare:sockets`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UsageEvent } from "@sdxc/billing";
import type { AnalyticsEngineMock, QueueMock } from "@sdxc/cloudflare-mocks";

import { BillingError } from "@sdxc/billing";
import { createAnalyticsEngine, createEnv, createQueue } from "@sdxc/cloudflare-mocks";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { MemoryTransport } from "@sdxc/mail/memory";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { failure, unwrap } from "@sdxc/result";
import { Database } from "remix/data-table";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { NotifyMessage } from "~/app/services/notify-queue";
import type { TcpCheckResult } from "~/app/services/tcp-check";
import type { InsertTcpMonitor } from "~/database/schema";

import { createTestBilling } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { installFlags } from "~/app/test/flags";
import { testMailer } from "~/app/test/mail";
import { tcpMonitors, teams } from "~/database/schema";

let checkTcpConnectionMock = vi.fn(
	async (_host: string, _port: number, _timeoutMs: number): Promise<TcpCheckResult> => ({
		status: "up",
		responseTimeMs: 10,
	}),
);

/** One `notify` message as it travels: the job it names, and the transition under `body`. */
interface NotifyEnvelope {
	job: "notify";
	body: NotifyMessage;
}

/**
 * The queue the sweep notifies through and the dataset it reports checks to. Both live at
 * module scope because the module under test captures `env` on import, so `beforeEach`
 * empties them rather than re-creating them.
 */
let queue: QueueMock<NotifyEnvelope> = createQueue<NotifyEnvelope>({ name: "notify" });
let pingResults: AnalyticsEngineMock = createAnalyticsEngine();

/** A sweep that enqueued nothing is a call that never happened, which `sent` cannot show. */
let sendBatch = vi.spyOn(queue, "sendBatch");

vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({ QUEUE: queue, PING_RESULTS: pingResults }),
}));
vi.doMock("~/app/services/tcp-check", () => ({
	checkTcpConnection: checkTcpConnectionMock,
}));

/**
 * The platform the job bills against, with the one call `ingestPings` makes spied on. The
 * platform is real — only the observation is added — so the events asserted below are the
 * ones the sweep actually built.
 */
let billing = createTestBilling();
let realIngest = billing.usage.ingest.bind(billing.usage);
let ingestMock = vi.spyOn(billing.usage, "ingest");

/** The job has no request behind it, so it reads the configured platform from this module. */
let realBillingModule = await import("~/app/initializers/billing");

vi.doMock("~/app/initializers/billing", () => ({ ...realBillingModule, polar: billing }));

let jobs = (await import("~/app/jobs")).default;
let { bindModels, publishModels } = await import("~/app/test/models");
let { Database: JobDatabase } = await import("@sdxc/database-middleware");
let checkTcp = (await import("./check-tcp")).default;

/** Every message the sweep put on the queue, in order, each wrapping one transition. */
function enqueued(): NotifyEnvelope[] {
	return queue.sent.map((message) => message.body);
}

/** Runs the handler over a context carrying the test's database, and returns its record. */
async function runJob(db: Database) {
	let record: Record<string, unknown> = {};
	let log = new Log({ kind: "job", sink: (emitted) => void (record = emitted) });
	let ctx = createJobContext(jobs.checkTcp, { id: "message-1", attempts: 1, log });
	ctx.set(JobDatabase, db, { property: "db" });
	publishModels(ctx, db);
	await installFlags(ctx);
	ctx.set(CurrentMailer, testMailer(new MemoryTransport()), { property: "email" });

	await checkTcp(ctx);
	log.emit();
	return record;
}

/** One breadcrumb the run left, for the assertions that read a note's own fields. */
function noteOf(record: Record<string, unknown>, name: string): Log.Note | undefined {
	return (record.notes as Log.Note[] | undefined)?.find((note) => note.name === name);
}

async function seedMonitor(
	db: Database,
	overrides: Partial<InsertTcpMonitor> = {},
	teamId = "team-1",
) {
	let models = bindModels(db);
	let monitor = unwrap(
		await models.tcpMonitors.create({
			team_id: teamId,
			name: "Example host",
			host: "example.com",
			port: 443,
			timeout_ms: 5000,
			is_enabled: true,
			...overrides,
		}),
	);
	if (!monitor.is_enabled) return monitor;
	return await db.update(tcpMonitors, monitor.id, { next_due_at: Date.now() });
}

/**
 * Seeds the team a monitor belongs to, which is what names the billing customer its checks
 * are billed to. Only the suites about metering need one, since a team the sweep can't
 * resolve an owner for is a supported (if unbillable) state.
 */
async function seedTeam(db: Database, teamId: string, ownerId: string) {
	return await db.create(
		teams,
		{ id: teamId, owner_id: ownerId, name: "Acme", slug: `acme-${teamId}`, logo: null },
		{ touch: true, returnRow: true },
	);
}

beforeEach(() => {
	checkTcpConnectionMock.mockReset();
	checkTcpConnectionMock.mockImplementation(async () => ({ status: "up", responseTimeMs: 10 }));
	queue.reset();
	sendBatch.mockClear();
	pingResults.reset();
	ingestMock.mockClear();
	ingestMock.mockImplementation(realIngest);
});

describe("checkTcp", () => {
	test("checks an enabled monitor, records the result, and enqueues a notification with no previous status", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db);

		checkTcpConnectionMock.mockImplementation(async () => ({
			status: "down",
			responseTimeMs: null,
		}));

		let record = await runJob(db);

		let updated = await models.tcpMonitors.inTeam("team-1").where({ id: monitor.id }).first();
		expect(updated?.last_status).toBe("down");
		expect(updated?.last_response_time_ms).toBeNull();
		expect(updated?.last_checked_at).not.toBeNull();

		let results = await models.tcpMonitorResults.recent(monitor.id);
		expect(results).toHaveLength(1);
		expect(results[0]!.status).toBe("down");

		expect(enqueued()).toEqual([
			{
				job: "notify",
				body: {
					monitorType: "tcp",
					monitorId: monitor.id,
					previousStatus: null,
					newStatus: "down",
				},
			},
		]);

		expect(record).toMatchObject({
			"checks.total": 1,
			"checks.succeeded": 1,
			"checks.failed": 0,
			"checks.notified": 1,
		});
	});

	test("skips monitors with checking disabled", async () => {
		let { db } = createTestDatabase();
		await seedMonitor(db, { is_enabled: false });

		await runJob(db);

		expect(checkTcpConnectionMock).not.toHaveBeenCalled();
		expect(enqueued()).toHaveLength(0);
	});

	test("skips a monitor whose configured interval hasn't come round yet", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { interval_seconds: 3600 });
		await db.update(
			tcpMonitors,
			monitor.id,
			{ next_due_at: Date.now() + 30 * 60_000 },
			{ touch: false },
		);

		await runJob(db);

		expect(checkTcpConnectionMock).not.toHaveBeenCalled();
	});

	test("checks a monitor once however many times the minute's cron is delivered", async () => {
		let { db } = createTestDatabase();
		await seedMonitor(db, { interval_seconds: 3600 });

		await runJob(db);
		await runJob(db);

		expect(checkTcpConnectionMock).toHaveBeenCalledTimes(1);
	});

	test("records a still-up monitor without enqueuing a notification", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db, { last_status: "up", last_response_time_ms: 10 });

		let record = await runJob(db);

		let results = await models.tcpMonitorResults.recent(monitor.id);
		expect(results).toHaveLength(1);
		expect(sendBatch).not.toHaveBeenCalled();

		expect(record).toMatchObject({ "checks.notified": 0 });
	});

	test("carries the monitor's pre-update last_status so the consumer can detect a recovery", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { last_status: "timeout", last_response_time_ms: null });

		await runJob(db);

		expect(enqueued()).toEqual([
			{
				job: "notify",
				body: {
					monitorType: "tcp",
					monitorId: monitor.id,
					previousStatus: "timeout",
					newStatus: "up",
				},
			},
		]);
	});

	test("continues checking remaining monitors and counts an error when one check throws", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let failing = await seedMonitor(db, { host: "fails.example.com", last_status: "up" });
		let healthy = await seedMonitor(db, { host: "ok.example.com", last_status: "down" });

		checkTcpConnectionMock.mockImplementation(async (host: string) => {
			if (host === "fails.example.com") throw new Error("Connection refused");
			return { status: "up", responseTimeMs: 10 };
		});

		let record = await runJob(db);

		expect(enqueued().map((message) => message.body.monitorId)).toEqual([healthy.id]);

		expect(record).toMatchObject({
			"checks.total": 2,
			"checks.succeeded": 1,
			"checks.failed": 1,
		});

		/** The failing monitor's cached fields are untouched — recordCheckResult never ran for it. */
		let failedRow = await models.tcpMonitors.inTeam("team-1").where({ id: failing.id }).first();
		expect(failedRow?.last_status).toBe("up");
		expect(failedRow?.last_checked_at).toBeNull();

		expect(noteOf(record, "checks.monitor_failed")?.["monitor.id"]).toBe(failing.id);
	});
});

/**
 * What a completed check reports, beyond its stored row: one Analytics Engine point, and
 * one billable ping folded into the sweep's single ingestion call. Both are keyed on a
 * check that finished, which is what keeps a failed connection attempt off the bill.
 */
describe("checkTcp ping reporting", () => {
	/** Every event the sweep handed the platform, flattened across the calls it made. */
	function ingestedEvents(): UsageEvent[] {
		return ingestMock.mock.calls.flatMap(([events]) => [...events]);
	}

	/**
	 * The monitor each data point was written for, in the order the sweep wrote them. A
	 * blob that is not text reads as empty, so it fails an assertion instead of sorting
	 * as an opaque value.
	 */
	function pingedMonitorIds(): string[] {
		return pingResults.dataPoints.map((point) => {
			let blob = point.blobs?.[0];
			return typeof blob === "string" ? blob : "";
		});
	}

	/** The id of the result row a monitor's check wrote, which its ping is keyed on. */
	async function resultId(db: Database, monitorId: string) {
		let models = bindModels(db);
		let [result] = await models.tcpMonitorResults.recent(monitorId);
		if (!result) throw new Error(`No result recorded for monitor ${monitorId}`);
		return result.id;
	}

	test("writes a data point carrying TCP's own status vocabulary", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);
		checkTcpConnectionMock.mockImplementation(async () => ({ status: "up", responseTimeMs: 25 }));

		await runJob(db);

		expect(pingResults.dataPoints).toEqual([
			{
				blobs: [monitor.id, "tcp", "up"],
				doubles: [25, 1, 0, 0],
				indexes: ["team-1"],
			},
		]);
	});

	test("reports zero latency for a connection that never answered", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);
		checkTcpConnectionMock.mockImplementation(async () => ({
			status: "timeout",
			responseTimeMs: null,
		}));

		await runJob(db);

		expect(pingResults.dataPoints).toContainEqual({
			blobs: [monitor.id, "tcp", "timeout"],
			doubles: [0, 1, 0, 0],
			indexes: ["team-1"],
		});
	});

	test("bills every check the sweep completed in a single ingestion call", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let first = await seedMonitor(db, { host: "one.example.com" });
		let second = await seedMonitor(db, { host: "two.example.com" });
		let third = await seedMonitor(db, { host: "three.example.com" });

		let record = await runJob(db);

		expect(ingestMock).toHaveBeenCalledTimes(1);
		let events = ingestedEvents();
		expect(events).toHaveLength(3);
		expect(
			events.map((event) => String(event.metadata?.monitorId)).sort((a, b) => a.localeCompare(b)),
		).toEqual([first.id, second.id, third.id].sort((a, b) => a.localeCompare(b)));
		expect(events).toContainEqual({
			name: "ping",
			customer: { externalId: "owner-1" },
			externalId: `ping:${await resultId(db, first.id)}`,
			metadata: { teamId: "team-1", type: "tcp", monitorId: first.id },
		});

		expect(record).toMatchObject({ "checks.ingested": 3 });
	});

	test("keys each ping on the result row its check wrote", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);

		await runJob(db);

		expect(ingestedEvents()[0]?.externalId).toBe(`ping:${await resultId(db, monitor.id)}`);
	});

	test("skips a monitor whose team names no owner without failing the sweep", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		await seedTeam(db, "team-1", "owner-1");
		let billable = await seedMonitor(db, { host: "billable.example.com" });
		let orphan = await seedMonitor(db, { host: "orphan.example.com" }, "team-2");

		let record = await runJob(db);

		expect(ingestedEvents().map((event) => event.metadata?.monitorId)).toEqual([billable.id]);
		let unbillable = noteOf(record, "checks.unbillable_team");
		expect(unbillable?.["monitor.id"]).toBe(orphan.id);
		expect(unbillable?.["team.id"]).toBe("team-2");

		expect(pingedMonitorIds().sort((a, b) => a.localeCompare(b))).toEqual(
			[billable.id, orphan.id].sort((a, b) => a.localeCompare(b)),
		);
		expect(await models.tcpMonitorResults.recent(orphan.id)).toHaveLength(1);
		expect(record).toMatchObject({ "checks.succeeded": 2, "checks.ingested": 1 });
	});

	test("a check that threw produces neither a data point nor a ping", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		await seedMonitor(db, { host: "fails.example.com" });
		let healthy = await seedMonitor(db, { host: "ok.example.com" });

		checkTcpConnectionMock.mockImplementation(async (host: string) => {
			if (host === "fails.example.com") throw new Error("Connection refused");
			return { status: "up", responseTimeMs: 10 };
		});

		await runJob(db);

		expect(pingedMonitorIds()).toEqual([healthy.id]);
		expect(ingestedEvents().map((event) => event.metadata?.monitorId)).toEqual([healthy.id]);
	});

	test("makes no ingestion call at all when the sweep claimed nothing", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");

		await runJob(db);

		expect(ingestMock).not.toHaveBeenCalled();
	});

	test("a rejected ingestion doesn't fail the sweep or its recorded results", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);
		ingestMock.mockImplementation(async () =>
			failure(new BillingError("refused", { code: "invalid_request", connection: "memory" })),
		);

		let record = await runJob(db);

		expect(await models.tcpMonitorResults.recent(monitor.id)).toHaveLength(1);
		expect(record).toMatchObject({ "checks.succeeded": 1 });
	});
});
