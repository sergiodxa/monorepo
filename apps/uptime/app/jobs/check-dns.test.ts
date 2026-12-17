/**
 * Unit tests for the `checkDns` job: which monitors a run claims, the domain sweep's
 * diff and counters, and the `notify` message an alert-worthy transition enqueues.
 *
 * A failed query is left out of the diff, keeping a resolver's bad minute from reading
 * as vanished records.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UsageEvent } from "@sdxc/billing";
import type { AnalyticsEngineMock, QueueMock } from "@sdxc/cloudflare-mocks";
import type { SqliteDatabase } from "@sdxc/cloudflare-mocks/sqlite";

import { BillingError } from "@sdxc/billing";
import { createAnalyticsEngine, createEnv, createQueue } from "@sdxc/cloudflare-mocks";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { MemoryTransport } from "@sdxc/mail/memory";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { failure, unwrap } from "@sdxc/result";
import { Database } from "remix/data-table";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { DnsRecordImport } from "~/app/models/dns-monitor-records";
import type { DnsNameSweep, DnsQueryOutcome } from "~/app/services/dns/check";
import type { DnsRecordType } from "~/app/services/dns/record-value";
import type { NotifyMessage } from "~/app/services/notify-queue";
import type { InsertDnsMonitor } from "~/database/schema";

import { createTestBilling } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { testMailer } from "~/app/test/mail";
import { dnsMonitors, teams } from "~/database/schema";

/** One answered `(name, type)` query: this is the whole RRset, and it is trustworthy. */
function answered(
	name: string,
	recordType: DnsRecordType,
	values: string[],
	responseTimeMs = 10,
): DnsQueryOutcome {
	return { name, recordType, values, responseTimeMs, errorMessage: null, suppressedByCname: false };
}

/** One query that did not answer. Its `values` are meaningless and must never be diffed. */
function failed(
	name: string,
	recordType: DnsRecordType,
	errorMessage = "DNS query returned status code 2",
): DnsQueryOutcome {
	return {
		name,
		recordType,
		values: [],
		responseTimeMs: 0,
		errorMessage,
		suppressedByCname: false,
	};
}

/** A name's sweep, with the two derived fields computed exactly as the resolver does. */
function sweepOf(name: string, outcomes: DnsQueryOutcome[]): DnsNameSweep {
	return {
		name,
		outcomes,
		queriesFailed: outcomes.filter((outcome) => outcome.errorMessage !== null).length,
		responseTimeMs: outcomes.reduce(
			(slowest, outcome) => Math.max(slowest, outcome.responseTimeMs),
			0,
		),
	};
}

/**
 * Resolves nothing and fails nothing, which is the neutral sweep: no answers means no diff,
 * so a test that doesn't care about records gets `ok` and zeroed counters.
 */
let sweepDnsNameMock = vi.fn(async (name: string): Promise<DnsNameSweep> => sweepOf(name, []));

/** One `notify` message as it travels: the job it names, and the transition under `body`. */
interface NotifyEnvelope {
	job: "notify";
	body: NotifyMessage;
}

/**
 * The queue the sweep notifies through and the dataset it reports checks to. Both live at
 * module scope because the module under test captures `env` on import, so `beforeEach`
 * clears them between tests, reusing the instances the import captured.
 */
let queue: QueueMock<NotifyEnvelope> = createQueue<NotifyEnvelope>({ name: "notify" });
let pingResults: AnalyticsEngineMock = createAnalyticsEngine();

/** A sweep that enqueued nothing is a call that never happened, which `sent` cannot show. */
let sendBatch = vi.spyOn(queue, "sendBatch");

vi.doMock("cloudflare:workers", () => ({
	env: createEnv<Env>({ QUEUE: queue, PING_RESULTS: pingResults }),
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

let realDnsCheckModule = await import("~/app/services/dns/check");

vi.doMock("~/app/services/dns/check", () => ({
	...realDnsCheckModule,
	sweepDnsName: sweepDnsNameMock,
}));

let jobs = (await import("~/app/jobs")).default;
let { bindModels, publishModels } = await import("~/app/test/models");
let { Database: JobDatabase } = await import("@sdxc/database-middleware");
let checkDns = (await import("./check-dns")).default;
let { QUERIES_PER_NAME } = realDnsCheckModule;
let { MAX_NAMES_PER_CHECK } = await import("~/app/services/dns/discovery");

/** Every message the sweep put on the queue, in order, each wrapping one transition. */
function enqueued(): NotifyEnvelope[] {
	return queue.sent.map((message) => message.body);
}

/** Runs the handler over a context carrying the test's database, and returns its record. */
async function runJob(db: Database) {
	let record: Record<string, unknown> = {};
	let log = new Log({ kind: "job", sink: (emitted) => void (record = emitted) });
	let ctx = createJobContext(jobs.checkDns, { id: "message-1", attempts: 1, log });
	ctx.set(JobDatabase, db, { property: "db" });
	publishModels(ctx, db);
	ctx.set(CurrentMailer, testMailer(new MemoryTransport()), { property: "email" });

	await checkDns(ctx);
	log.emit();
	return record;
}

/** One breadcrumb the run left, for the assertions that read a note's own fields. */
function noteOf(record: Record<string, unknown>, name: string): Log.Note | undefined {
	return (record.notes as Log.Note[] | undefined)?.find((note) => note.name === name);
}

/** Every breadcrumb of one name the run left, for the assertions that count them. */
function notesOf(record: Record<string, unknown>, name: string): Log.Note[] {
	return (record.notes as Log.Note[] | undefined)?.filter((note) => note.name === name) ?? [];
}

async function seedMonitor(
	db: Database,
	overrides: Partial<InsertDnsMonitor> = {},
	teamId = "team-1",
) {
	let models = bindModels(db);
	let monitor = unwrap(
		await models.dnsMonitors.create({
			team_id: teamId,
			name: "Example domain",
			domain: "example.com",
			is_enabled: true,
			...overrides,
		}),
	);
	if (!monitor.is_enabled) return monitor;
	return await db.update(dnsMonitors, monitor.id, { next_due_at: Date.now() });
}

/** A watched record as discovery imported it: resolved, enabled, `ok`. */
async function seedRecord(db: Database, monitorId: string, overrides: Partial<DnsRecordImport>) {
	let models = bindModels(db);
	await models.dnsMonitorRecords.importMany(monitorId, [
		{
			name: "example.com",
			record_type: "A",
			value: "1.2.3.4",
			source: "resolver",
			is_enabled: true,
			status: "ok",
			last_seen_at: Date.now(),
			...overrides,
		},
	]);
}

/** Gives a monitor `count` distinct tracked names, for the budget and cap assertions. */
async function seedNames(db: Database, monitorId: string, count: number, suffix: string) {
	let models = bindModels(db);
	await models.dnsMonitorRecords.importMany(
		monitorId,
		Array.from({ length: count }, (_, index) => ({
			name: `n${index}.${suffix}`,
			record_type: "A" as const,
			value: `10.0.0.${index}`,
			source: "resolver" as const,
			is_enabled: true,
			status: "ok" as const,
			last_seen_at: Date.now(),
		})),
	);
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

/**
 * Makes recording `monitorId`'s check abort inside SQLite, so its check throws partway
 * through the sweep the way a failed D1 write does, leaving the monitor row untouched.
 */
function failChecksFor(sqliteDb: SqliteDatabase, monitorId: string): void {
	sqliteDb.exec(
		`CREATE TRIGGER fail_dns_result BEFORE INSERT ON dns_monitor_results
		 WHEN NEW.dns_monitor_id = '${monitorId}'
		 BEGIN SELECT RAISE(ABORT, 'D1 write failed'); END`,
	);
}

/** The single result row a monitor's check wrote. */
async function onlyResult(db: Database, monitorId: string) {
	let models = bindModels(db);
	let results = await models.dnsMonitorResults.recent(monitorId);
	expect(results).toHaveLength(1);
	return results[0]!;
}

beforeEach(() => {
	sweepDnsNameMock.mockReset();
	sweepDnsNameMock.mockImplementation(async (name: string) => sweepOf(name, []));
	queue.reset();
	sendBatch.mockClear();
	pingResults.reset();
	ingestMock.mockClear();
	ingestMock.mockImplementation(realIngest);
});

describe("checkDns", () => {
	test("sweeps a monitor's tracked names, records the diff's counters, and enqueues a notification with no previous status", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db);
		await seedRecord(db, monitor.id, {});

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "A", ["5.6.7.8"], 42)]),
		);

		let record = await runJob(db);

		expect(sweepDnsNameMock).toHaveBeenCalledWith("example.com");

		let updated = await models.dnsMonitors.inTeam("team-1").where({ id: monitor.id }).first();
		expect(updated?.last_status).toBe("changed");
		expect(updated?.last_checked_at).not.toBeNull();

		let result = await onlyResult(db, monitor.id);
		expect(result.status).toBe("changed");
		expect(result.response_time_ms).toBe(42);
		expect(result.records_checked).toBe(1);
		expect(result.records_changed).toBe(1);
		expect(result.records_missing).toBe(0);
		expect(result.records_new).toBe(0);
		expect(result.queries_failed).toBe(0);

		expect(enqueued()).toEqual([
			{
				job: "notify",
				body: {
					monitorType: "dns",
					monitorId: monitor.id,
					previousStatus: null,
					newStatus: "changed",
				},
			},
		]);

		expect(record).toMatchObject({
			"checks.total": 1,
			"checks.succeeded": 1,
			"checks.failed": 0,
			"checks.deferred": 0,
			"checks.notified": 1,
		});
	});

	test("skips monitors with checking disabled", async () => {
		let { db } = createTestDatabase();
		await seedMonitor(db, { is_enabled: false });

		await runJob(db);

		expect(sweepDnsNameMock).not.toHaveBeenCalled();
		expect(enqueued()).toHaveLength(0);
	});

	test("skips a monitor whose configured interval hasn't come round yet", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { interval_seconds: 3600 });
		await db.update(
			dnsMonitors,
			monitor.id,
			{ next_due_at: Date.now() + 30 * 60_000 },
			{ touch: false },
		);

		await runJob(db);

		expect(sweepDnsNameMock).not.toHaveBeenCalled();
	});

	test("checks a monitor once however many times the minute's cron is delivered", async () => {
		let { db } = createTestDatabase();
		await seedMonitor(db, { interval_seconds: 3600 });

		await runJob(db);
		await runJob(db);

		expect(sweepDnsNameMock).toHaveBeenCalledTimes(1);
	});

	test("records a still-ok monitor without enqueuing a notification", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { last_status: "ok" });
		await seedRecord(db, monitor.id, {});

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "A", ["1.2.3.4"])]),
		);

		let record = await runJob(db);

		let result = await onlyResult(db, monitor.id);
		expect(result.status).toBe("ok");
		expect(result.records_checked).toBe(1);
		expect(sendBatch).not.toHaveBeenCalled();

		expect(record).toMatchObject({ "checks.notified": 0 });
	});

	test("carries the monitor's pre-update last_status so the consumer can detect a recovery", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { last_status: "changed" });

		await runJob(db);

		expect(enqueued()).toEqual([
			{
				job: "notify",
				body: {
					monitorType: "dns",
					monitorId: monitor.id,
					previousStatus: "changed",
					newStatus: "ok",
				},
			},
		]);
	});

	test("continues sweeping remaining monitors and counts an error when one monitor's check throws", async () => {
		let { db, sqliteDb } = createTestDatabase();
		let models = bindModels(db);
		let failing = await seedMonitor(db, { domain: "fails.example.com" });
		let healthy = await seedMonitor(db, { domain: "ok.example.com", last_status: "error" });
		failChecksFor(sqliteDb, failing.id);

		let record = await runJob(db);

		expect(enqueued().map((message) => message.body.monitorId)).toEqual([healthy.id]);

		expect(record).toMatchObject({
			"checks.total": 2,
			"checks.succeeded": 1,
			"checks.failed": 1,
		});

		/** The failing monitor's cached fields are untouched — its check result never landed. */
		let failedRow = await models.dnsMonitors.inTeam("team-1").where({ id: failing.id }).first();
		expect(failedRow?.last_status).toBeNull();
		expect(await models.dnsMonitorResults.recent(failing.id)).toHaveLength(0);

		expect(noteOf(record, "checks.monitor_failed")?.["monitor.id"]).toBe(failing.id);
	});

	test("sweeps the apex alone when the monitor tracks no names at all", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db, { domain: "unimported.example.com" });

		let record = await runJob(db);

		expect(sweepDnsNameMock.mock.calls).toEqual([["unimported.example.com"]]);

		/**
		 * A domain nobody pasted a zone file for legitimately covers its apex and nothing
		 * else, which is a different situation from an import that produced nothing.
		 */
		let note = noteOf(record, "checks.no_tracked_names");
		expect(note?.["monitor.id"]).toBe(monitor.id);
		expect(note?.zone_file_imported).toBe(false);
	});
});

/**
 * The rule the whole feature turns on: a query that failed tells us nothing, and telling a
 * customer their records vanished because our resolver had a bad minute is the one failure
 * mode this sweep must not have.
 */
describe("checkDns failed queries", () => {
	test("omits a failed query from the diff instead of passing it as an empty answer", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db);
		await seedRecord(db, monitor.id, { record_type: "MX", value: "10 mx1.example.com" });

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [failed(name, "MX", "DNS query returned status code 2")]),
		);

		await runJob(db);

		let result = await onlyResult(db, monitor.id);
		/**
		 * Nothing was diffed, so nothing is missing: the check reports uncertainty, and the
		 * record is left exactly as it was found.
		 */
		expect(result.status).toBe("error");
		expect(result.queries_failed).toBe(1);
		expect(result.records_missing).toBe(0);
		expect(result.records_checked).toBe(0);
		expect(result.error_message).toBe("DNS query returned status code 2");

		let [stored] = await models.dnsMonitorRecords.listByMonitor(monitor.id);
		expect(stored?.status).toBe("ok");
		expect(stored?.last_checked_at).toBeNull();
	});

	test("diffs an empty answer as missing, since empty is a fact and a failure is not", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db);
		await seedRecord(db, monitor.id, { record_type: "MX", value: "10 mx1.example.com" });

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "MX", [])]),
		);

		await runJob(db);

		let result = await onlyResult(db, monitor.id);
		expect(result.status).toBe("changed");
		expect(result.records_missing).toBe(1);
		expect(result.queries_failed).toBe(0);

		let [stored] = await models.dnsMonitorRecords.listByMonitor(monitor.id);
		expect(stored?.status).toBe("missing");
	});

	test("reports error even when the answered half of the sweep found a change", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db);
		await seedRecord(db, monitor.id, {});

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "A", ["5.6.7.8"]), failed(name, "TXT")]),
		);

		await runJob(db);

		/**
		 * An incomplete answer is reported as `error`, which outranks `changed` — the honest
		 * summary for a check that came back partial. The counters still carry what was found.
		 */
		let result = await onlyResult(db, monitor.id);
		expect(result.status).toBe("error");
		expect(result.records_changed).toBe(1);
		expect(result.queries_failed).toBe(1);
	});

	test("imports a newly resolved record disabled and counts it as new", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitor = await seedMonitor(db);

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "TXT", ["v=spf1 -all"])]),
		);

		await runJob(db);

		let result = await onlyResult(db, monitor.id);
		expect(result.status).toBe("changed");
		expect(result.records_new).toBe(1);

		let [stored] = await models.dnsMonitorRecords.listByMonitor(monitor.id);
		expect(stored?.status).toBe("new");
		expect(stored?.is_enabled).toBeFalsy();
	});

	test("records the slowest query rather than the sum across the names it swept", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db);
		await seedNames(db, monitor.id, 2, "slow.example.com");

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "A", [], name.startsWith("n0.") ? 42 : 17)]),
		);

		await runJob(db);

		/** The column feeds a latency chart; summing would quietly make it a cost chart. */
		expect((await onlyResult(db, monitor.id)).response_time_ms).toBe(42);
	});
});

/**
 * The per-invocation subrequest ceiling is a hard failure, so the sweep bounds itself
 * against it. What matters is that neither bound can ever read as "these records are gone".
 */
describe("checkDns query budget", () => {
	test("sweeps at most the per-check name cap and records the rest as unanswered queries", async () => {
		let { db } = createTestDatabase();
		let monitor = await seedMonitor(db);
		/** Past the cap an import would have refused, which is the only way a monitor gets here. */
		await seedNames(db, monitor.id, 105, "capped.example.com");

		let record = await runJob(db);

		expect(sweepDnsNameMock).toHaveBeenCalledTimes(MAX_NAMES_PER_CHECK);

		let result = await onlyResult(db, monitor.id);
		/**
		 * The names past the cap (105 tracked plus the apex) count every type as unanswered:
		 * partial, and reported as partial.
		 */
		expect(result.queries_failed).toBe((106 - MAX_NAMES_PER_CHECK) * QUERIES_PER_NAME);
		expect(result.status).toBe("error");
		expect(result.records_missing).toBe(0);

		let truncated = noteOf(record, "checks.sweep_truncated");
		expect(truncated?.["monitor.id"]).toBe(monitor.id);
		expect(truncated?.swept).toBe(MAX_NAMES_PER_CHECK);
	});

	test("defers a monitor the invocation has no query budget left for instead of failing it", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let monitors = [];
		for (let index = 0; index < 4; index++) {
			let monitor = await seedMonitor(db, { domain: `d${index}.example.com` });
			await seedNames(
				db,
				monitor.id,
				Math.floor(MAX_NAMES_PER_CHECK * 0.45),
				`d${index}.example.com`,
			);
			monitors.push(monitor);
		}

		let record = await runJob(db);

		/**
		 * The query budget buys {@link MAX_NAMES_PER_CHECK} names: three monitors are swept, two in
		 * full and one truncated, and the fourth waits for the next delivery.
		 */
		expect(sweepDnsNameMock).toHaveBeenCalledTimes(MAX_NAMES_PER_CHECK);

		let deferred = notesOf(record, "checks.deferred");
		expect(deferred).toHaveLength(1);

		let deferredId = deferred[0]?.["monitor.id"];
		/** Deferred entirely: no result row, no cached status, and nothing billed for it. */
		expect(await models.dnsMonitorResults.recent(String(deferredId))).toHaveLength(0);
		let row = await models.dnsMonitors
			.inTeam("team-1")
			.where({ id: String(deferredId) })
			.first();
		expect(row?.last_status).toBeNull();
		/** Re-armed so the very next cron delivery gets another try, keeping the retry close. */
		expect(row?.next_due_at).not.toBeNull();
		expect(row!.next_due_at!).toBeLessThanOrEqual(Date.now());

		expect(record).toMatchObject({
			"checks.succeeded": 3,
			"checks.deferred": 1,
			"checks.failed": 0,
			"checks.ingested": 0,
		});

		expect(monitors).toHaveLength(4);
	});
});

/**
 * What a completed check reports, beyond its stored row: one Analytics Engine point, and
 * one billable ping folded into the sweep's single ingestion call. Both are keyed on a
 * check that finished, which is what keeps a failed lookup off the bill.
 */
describe("checkDns ping reporting", () => {
	/** Every event the sweep handed the platform, flattened across the calls it made. */
	function ingestedEvents(): UsageEvent[] {
		return ingestMock.mock.calls.flatMap(([events]) => [...events]);
	}

	/**
	 * The monitor each data point was written for, in the order the sweep wrote them. A
	 * non-string blob reads as empty text, turning a mismatch into a visible assertion
	 * failure.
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
		let [result] = await models.dnsMonitorResults.recent(monitorId);
		if (!result) throw new Error(`No result recorded for monitor ${monitorId}`);
		return result.id;
	}

	test("writes a data point carrying DNS's own status rather than a remap onto up/down", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);
		await seedRecord(db, monitor.id, {});

		sweepDnsNameMock.mockImplementation(async (name: string) =>
			sweepOf(name, [answered(name, "A", ["5.6.7.8"], 42)]),
		);

		await runJob(db);

		/**
		 * `changed` is DNS's own vocabulary; every reader filters to one ping type before
		 * comparing statuses, so each vocabulary stays independent of the other.
		 */
		expect(pingResults.dataPoints).toEqual([
			{
				blobs: [monitor.id, "dns", "changed"],
				doubles: [42, 1, 0, 0],
				indexes: ["team-1"],
			},
		]);
	});

	test("bills one ping per monitor per check, however many queries the sweep made", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);
		await seedNames(db, monitor.id, 12, "billing.example.com");

		await runJob(db);

		/**
		 * Twelve tracked names plus the apex is 78 queries and exactly one ping: the public
		 * resolver charges per lookup at zero, so a sweep costs what any other check costs.
		 */
		expect(sweepDnsNameMock).toHaveBeenCalledTimes(13);
		let events = ingestedEvents();
		expect(events).toHaveLength(1);
		expect(events[0]?.externalId).toBe(`ping:${await resultId(db, monitor.id)}`);
	});

	test("bills every check the sweep completed in a single ingestion call", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let first = await seedMonitor(db, { domain: "one.example.com" });
		let second = await seedMonitor(db, { domain: "two.example.com" });
		let third = await seedMonitor(db, { domain: "three.example.com" });

		let record = await runJob(db);

		/** One call, three pings — a sweep of eighty monitors still costs a single subrequest. */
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
			metadata: { teamId: "team-1", type: "dns", monitorId: first.id },
		});

		expect(record).toMatchObject({ "checks.ingested": 3 });
	});

	test("keys each ping on the result row its check wrote", async () => {
		let { db } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let monitor = await seedMonitor(db);

		await runJob(db);

		/**
		 * The row id is the only thing about a completed check that is unique and already
		 * persisted, so it's what the platform dedupes a re-recorded check on: one check, one ping.
		 */
		expect(ingestedEvents()[0]?.externalId).toBe(`ping:${await resultId(db, monitor.id)}`);
	});

	test("skips a monitor whose team names no owner without failing the sweep", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		await seedTeam(db, "team-1", "owner-1");
		let billable = await seedMonitor(db, { domain: "billable.example.com" });
		/** A team row that's gone, leaving the ping without a billing customer to charge. */
		let orphan = await seedMonitor(db, { domain: "orphan.example.com" }, "team-2");

		let record = await runJob(db);

		expect(ingestedEvents().map((event) => event.metadata?.monitorId)).toEqual([billable.id]);
		let unbillable = noteOf(record, "checks.unbillable_team");
		expect(unbillable?.["monitor.id"]).toBe(orphan.id);
		expect(unbillable?.["team.id"]).toBe("team-2");

		/**
		 * Its check still ran, was still recorded, and still counts as a success; the missing
		 * customer costs it just the ping's billing.
		 */
		expect(pingedMonitorIds().sort((a, b) => a.localeCompare(b))).toEqual(
			[billable.id, orphan.id].sort((a, b) => a.localeCompare(b)),
		);
		expect(await models.dnsMonitorResults.recent(orphan.id)).toHaveLength(1);
		expect(record).toMatchObject({ "checks.succeeded": 2, "checks.ingested": 1 });
	});

	test("a check that threw produces neither a data point nor a ping", async () => {
		let { db, sqliteDb } = createTestDatabase();
		await seedTeam(db, "team-1", "owner-1");
		let failing = await seedMonitor(db, { domain: "fails.example.com" });
		let healthy = await seedMonitor(db, { domain: "ok.example.com" });
		failChecksFor(sqliteDb, failing.id);

		await runJob(db);

		/** A check that threw leaves no result row, so the ping report has nothing to key on. */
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

		expect(await models.dnsMonitorResults.recent(monitor.id)).toHaveLength(1);
		expect(record).toMatchObject({ "checks.succeeded": 1 });
	});
});
