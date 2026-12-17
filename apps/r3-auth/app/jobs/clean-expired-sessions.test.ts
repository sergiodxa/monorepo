/**
 * Tests for the daily session sweep, run against the real schema: it must delete every
 * row whose expiry has passed, leave every live row alone, and leave the table untouched
 * when nothing has expired. The handler is a function over a context, so each test builds
 * one and hands it the database and the models bound to it itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database as DataTableDatabase } from "remix/data-table";

import { publishModels } from "@sdxc/data-model/testing";
import { Database } from "@sdxc/database-middleware";
import { toMs } from "@sdxc/duration";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { beforeEach, describe, expect, test } from "vitest";

import type { AuthModels } from "~/app/models";

import jobs from "~/app/jobs";
import handler from "~/app/jobs/clean-expired-sessions";
import registry from "~/app/models";
import { createTestModels } from "~/app/test/models";
import { sessions } from "~/database/schema";

let db: DataTableDatabase;
let models: AuthModels;
let subjectId: string;
let clientId: string;

/**
 * Inserts a session row expiring at the given instant, written straight through the table
 * so the expiry can sit in the past, which is the case the sweep is about.
 */
async function createSession(expiresAt: number): Promise<string> {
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

/**
 * Runs the sweep against a context carrying the test database and the models bound to it,
 * published the way the middleware publishes them. The run is
 * recorded into a log the caller can read back.
 *
 * @returns The record the run emitted.
 */
async function run(): Promise<Record<string, unknown>> {
	let records: Record<string, unknown>[] = [];
	let log = new Log({ kind: "job", sink: (record) => void records.push(record) });
	let ctx = createJobContext(jobs.cleanExpiredSessions, { id: "message-1", attempts: 1, log });
	ctx.set(Database, db, { property: "db" });
	publishModels(ctx, registry, { db });

	await log.run(() => handler(ctx));

	return records[0]!;
}

beforeEach(async () => {
	({ db, models } = createTestModels());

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

describe("cleanExpiredSessions", () => {
	test("keeps the monitor id the cron monitor already watches", () => {
		expect(jobs.cleanExpiredSessions.meta.monitorId).toBe("74f508a2-e6e9-4f01-8c25-2884330e7870");
	});

	test("deletes expired sessions and keeps live ones", async () => {
		let expired = await createSession(Date.now() - 1000);
		let alsoExpired = await createSession(Date.now() - 30 * 24 * 60 * 60 * 1000);
		let live = await createSession(Date.now() + 60 * 1000);

		let record = await run();

		let remaining = await db.findMany(sessions);
		expect(remaining.map((row) => row.id)).toEqual([live]);
		expect(record).toMatchObject({ outcome: "ok", "sessions.expired": 2, "sessions.deleted": 2 });
		expect(remaining.map((row) => row.id)).not.toContain(expired);
		expect(remaining.map((row) => row.id)).not.toContain(alsoExpired);
	});

	test("does nothing when no session has expired", async () => {
		let live = await createSession(Date.now() + 60 * 1000);

		let record = await run();

		expect((await db.findMany(sessions)).map((row) => row.id)).toEqual([live]);
		expect(record).toMatchObject({ "sessions.expired": 0 });
		expect(record).not.toHaveProperty("sessions.deleted");
	});

	test("leaves an empty table alone", async () => {
		await run();

		expect(await db.count(sessions)).toBe(0);
	});

	test("deletes email codes whose send budget reset, even with no session expired", async () => {
		await models.emailCodes.issue(
			"old@example.com",
			{ codeHash: "hash-old", nonceHash: "nonce" },
			Date.now() - toMs("2 days"),
		);
		await models.emailCodes.issue(
			"new@example.com",
			{ codeHash: "hash-new", nonceHash: "nonce" },
			Date.now(),
		);

		let record = await run();

		expect(await models.emailCodes.findByAddress("old@example.com")).toBeNull();
		expect(await models.emailCodes.findByAddress("new@example.com")).not.toBeNull();
		expect(record["email_codes.deleted"]).toBe(1);
	});

	test("deletes AI tools nobody used in time", async () => {
		let connect = async (name: string, expiresAt: number) =>
			unwrap(
				await models.agentConnections.create({
					subject_id: subjectId,
					client_id: clientId,
					agent_id: "https://tool.example.com/client.json",
					agent_name: name,
					access: "view",
					refresh_token_hash: null,
					previous_token_hash: null,
					renewed_at: Date.now(),
					expires_at: expiresAt,
				}),
			);
		await connect("Unused", Date.now() - 1000);
		await connect("Used", Date.now() + 60_000);

		let record = await run();

		let left = await models.agentConnections.query().all();
		expect(left.map((row) => row.agent_name)).toEqual(["Used"]);
		expect(record["agents.deleted"]).toBe(1);
	});
});
