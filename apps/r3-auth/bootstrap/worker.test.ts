/**
 * Tests for the worker's cron and queue handlers: the cron enqueues the
 * sweep only for its own expression, and the queue acks a body it cannot
 * read on the first try — writing it to the dead-letter queue, since a
 * schema mismatch persists across redeliveries — while a batch arriving on
 * that queue is recorded and acked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database as DataTableDatabase } from "remix/data-table";

import { createEnv, createExecutionContext, createQueue } from "@sdxc/cloudflare-mocks";
import { unwrap } from "@sdxc/result";
import { createRecordingCache } from "@sdxc/workers-cache";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

/** The queue the cron produces into. */
let queue = createQueue({ name: "auth" });

/** The queue a refused body is written to, and the second one this worker consumes. */
let dlq = createQueue({ name: "auth-dlq" });

/** The ping token; unset, the sweep sends no ping and a test stays off the network. */
let uptimeToken: string | undefined;

/** Collects the work the worker defers, so a test can await what it started. */
let context = createExecutionContext();

/**
 * Runs at module scope, before the dynamic worker import below resolves
 * `cloudflare:workers`, so that import sees this mock already registered.
 */
vi.doMock("cloudflare:workers", () => ({
	cache: createRecordingCache(),
	env: createEnv<Env>({
		QUEUE: queue,
		DLQ: dlq,
		/** Read at call time, so a test about the ping can hand the worker a token. */
		get UPTIME_CRON_API_KEY() {
			return uptimeToken;
		},
		/** Undefined here as they are deployed while the picture check is off. */
		ARACHNID_SHIELD_USERNAME: undefined,
		ARACHNID_SHIELD_PASSWORD: undefined,
	}),
	/**
	 * Reads `context` at call time, so reassigning it between tests takes
	 * effect here.
	 */
	waitUntil(promise: Promise<unknown>) {
		context.waitUntil(promise);
	},
}));

/**
 * Hands every job the database this file seeds, read at call time so each test's own
 * database is the one the sweep under test sweeps.
 */
vi.doMock("~/app/initializers/database", () => ({ openDatabase: () => db }));

/**
 * The worker under test, imported once here at module scope. It reaches the
 * whole application graph, so loading it up front keeps that cost off each
 * test's own time budget.
 */
let { default: worker } = await import("./worker");

let db: DataTableDatabase;
let subjectId: string;
let clientId: string;

/**
 * Delivers a batch to the worker's queue handler from whichever of the two
 * queues it consumes and reports each message's disposition. Hands `context`
 * to `consume` so the pass waits for the sweep's `waitUntil` ack to land
 * before reading dispositions.
 */
async function deliverFrom(binding: typeof queue, bodies: unknown[]) {
	for (let body of bodies) await binding.send(body);

	return binding.consume(
		(batch) => worker.queue?.(batch as unknown as Parameters<NonNullable<typeof worker.queue>>[0]),
		{ context },
	);
}

/** Delivers a batch on the work queue, the way a message the cron enqueued arrives. */
async function deliver(...bodies: unknown[]) {
	return await deliverFrom(queue, bodies);
}

/** Delivers a batch on the dead-letter queue, the way an exhausted message arrives. */
async function deliverDeadLettered(...bodies: unknown[]) {
	return await deliverFrom(dlq, bodies);
}

async function schedule(cron: string) {
	await worker.scheduled?.({
		cron,
		scheduledTime: Date.now(),
		noRetry() {},
	} as unknown as Parameters<NonNullable<typeof worker.scheduled>>[0]);

	await context.settled();
}

beforeEach(async () => {
	queue.reset();
	dlq.reset();
	uptimeToken = undefined;
	context = createExecutionContext();

	let { createTestModels } = await import("~/app/test/models");

	let { db: database, models } = createTestModels();
	db = database;

	let client = unwrap(
		await models.clients.create({
			name: "Client App",
			redirect_uri: "https://client.example.com/callback",
			logout_uri: "https://client.example.com/logout",
		}),
	);
	let subject = unwrap(
		await models.subjects.create({
			email_address: "jane@example.com",
			display_name: "Jane Doe",
			username: "jane",
			avatar: "https://example.com/jane.png",
		}),
	);

	clientId = client.id;
	subjectId = subject.id;
});

async function createSession(expiresAt: number): Promise<string> {
	let { generateUUID } = await import("@sdxc/uuid/v4");
	let { sessions } = await import("~/database/schema");

	let session = await db.create(
		sessions,
		{
			id: generateUUID(),
			subject_id: subjectId,
			client_id: clientId,
			ip_address: null,
			user_agent: null,
			expires_at: expiresAt,
		},
		{ touch: true, returnRow: true },
	);

	return session.id;
}

describe("scheduled", () => {
	test("enqueues the sweep, both reminders, the due deletions and the lost checks on the daily trigger", async () => {
		await schedule("0 0 * * *");
		expect(queue.messages.map((message) => message.body)).toMatchObject([
			{ job: "cleanExpiredSessions" },
			{ job: "remindTwoStepResets" },
			{ job: "remindRecoveries" },
			{ job: "avatars.recheck" },
			{ job: "accounts.erase" },
		]);
	});

	test("enqueues nothing for any other trigger", async () => {
		await schedule("*/5 * * * *");
		await schedule("0 1 * * *");
		expect(queue.messages).toEqual([]);
	});
});

describe("queue", () => {
	test("runs the sweep for a valid message", async () => {
		let expired = await createSession(Date.now() - 1000);
		let live = await createSession(Date.now() + 60 * 1000);

		let result = await deliver({ job: "cleanExpiredSessions" });

		let { sessions } = await import("~/database/schema");
		let remaining = (await db.findMany(sessions)).map((row) => row.id);
		expect(remaining).toEqual([live]);
		expect(remaining).not.toContain(expired);
		expect(result.acked).toHaveLength(1);
		expect(result.retried).toHaveLength(0);
	});

	test("acks an unknown message type without running anything", async () => {
		let expired = await createSession(Date.now() - 1000);

		let result = await deliver({ type: "somethingElse" });

		let { sessions } = await import("~/database/schema");
		expect((await db.findMany(sessions)).map((row) => row.id)).toEqual([expired]);
		expect(result.acked).toHaveLength(1);
		expect(result.retried).toHaveLength(0);
	});

	test("acks a body that is not an object at all", async () => {
		let result = await deliver(null, "cleanExpiredSessions", 7, { nope: true });

		expect(result.acked).toHaveLength(4);
		expect(result.retried).toHaveLength(0);
	});

	test("writes a body naming no job to the dead-letter queue, wrapped", async () => {
		let result = await deliver({ job: "nope" });

		expect(dlq.messages.map((message) => message.body)).toEqual([{ invalid: { job: "nope" } }]);
		expect(result.acked).toHaveLength(1);
		expect(result.retried).toHaveLength(0);
	});

	test("records a dead-lettered batch and acks it rather than running the job it names", async () => {
		let expired = await createSession(Date.now() - 1000);

		let result = await deliverDeadLettered({ job: "cleanExpiredSessions" });

		let { sessions } = await import("~/database/schema");
		expect((await db.findMany(sessions)).map((row) => row.id)).toEqual([expired]);
		expect(result.acked).toHaveLength(1);
		expect(result.retried).toHaveLength(0);
	});

	test("processes the valid messages of a mixed batch", async () => {
		let expired = await createSession(Date.now() - 1000);

		let result = await deliver({ job: "nope" }, { job: "cleanExpiredSessions" });

		let { sessions } = await import("~/database/schema");
		expect(await db.count(sessions)).toBe(0);
		expect(expired).toBeTruthy();
		expect(result.acked).toHaveLength(2);
		expect(result.retried).toHaveLength(0);
	});
});

describe("cron monitor ping", () => {
	/**
	 * Runs the sweep while Uptime answers its ping with `status`.
	 *
	 * @returns The delivery, the pings Uptime received and every degraded record.
	 */
	async function sweep(status: number) {
		let pings: { id: unknown; authorization: string | null }[] = [];
		let server = setupServer(
			http.post("https://uptime.sergiodxa.com/api/v1/cron-jobs/:id/ping", ({ params, request }) => {
				pings.push({ id: params.id, authorization: request.headers.get("Authorization") });
				return new HttpResponse(null, { status });
			}),
		);
		server.listen({ onUnhandledRequest: "error" });
		let warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => {
			server.close();
			warn.mockRestore();
		});

		let result = await deliver({ job: "cleanExpiredSessions" });
		return { result, pings, degraded: JSON.stringify(warn.mock.calls) };
	}

	test("reports a completed sweep to its monitor", async () => {
		uptimeToken = "uptime_test";

		let { pings, degraded } = await sweep(201);

		expect(pings).toEqual([
			{ id: "74f508a2-e6e9-4f01-8c25-2884330e7870", authorization: "Bearer uptime_test" },
		]);
		expect(degraded).not.toContain("uptime.ping_failed");
	});

	test("records a ping Uptime refuses, and still acks the sweep", async () => {
		uptimeToken = "uptime_revoked";

		let { result, degraded } = await sweep(401);

		expect(degraded).toContain("uptime.ping_failed");
		expect(degraded).toContain("refused");
		expect(degraded).toContain("401");
		expect(degraded).not.toContain("uptime_revoked");
		expect(result.acked).toHaveLength(1);
		expect(result.retried).toHaveLength(0);
	});

	test("records a ping skipped for want of a token", async () => {
		let { pings, degraded } = await sweep(201);

		expect(pings).toEqual([]);
		expect(degraded).toContain("uptime.ping_failed");
		expect(degraded).toContain("unconfigured");
	});
});
