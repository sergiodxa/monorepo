/**
 * Unit tests for the subscriptions projection model: the snapshot write's idempotency and its
 * out-of-order guard, the three-state entitlement read, the scheduling write, and the
 * sweep still claiming an owner nothing is known about. Runs against in-memory SQLite
 * with every migration applied, so the raw upsert and the cross-table `next_due_at`
 * writes are exercised as real SQL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { UptimeModels } from "~/app/models";

import { MONITORING_PRODUCT } from "~/app/initializers/billing";
import { claimDue } from "~/app/services/scheduling";
import {
	createRevokedSubscription,
	emptyEntitlementState,
	entitlementState,
} from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { bindModels, recordJobs } from "~/app/test/models";
import { dnsMonitors, flowMonitors, monitors, tcpMonitors, teams } from "~/database/schema";

type Db = ReturnType<typeof createTestDatabase>["db"];

/** `stateFor` logs every unknown owner; silenced so the suite's output stays readable. */
vi.spyOn(console, "info").mockImplementation(() => {});

let db: Db;
let models: UptimeModels;

beforeEach(() => {
	({ db } = createTestDatabase());
	models = bindModels(db, recordJobs().jobs);
});

async function createTeam(db: Db, ownerId: string) {
	return await db.create(
		teams,
		{
			id: generateUUID(),
			owner_id: ownerId,
			name: "Acme",
			slug: `acme-${generateUUID()}`,
			logo: null,
		},
		{ touch: true, returnRow: true },
	);
}

async function createMonitor(db: Db, teamId: string, changes: Record<string, unknown> = {}) {
	return await db.create(
		monitors,
		{
			id: generateUUID(),
			team_id: teamId,
			author_id: "author-1",
			name: "Site",
			url: "https://example.com",
			interval_seconds: 60,
			enabled_at: Date.now(),
			next_due_at: Date.now(),
			...changes,
		},
		{ touch: true, returnRow: true },
	);
}

describe("subscriptions.sync", () => {
	test("maps a snapshot onto the projection's columns", async () => {
		let synced = await models.subscriptions.sync("owner-1", entitlementState());

		expect(synced).toEqual({ applied: true, changed: true, entitled: true });

		let [row] = await models.subscriptions.query().all();
		expect(row?.external_customer_id).toBe("owner-1");
		expect(row?.billing_subscription_id).toBe("sub_1");
		expect(row?.billing_product_slug).toBe(MONITORING_PRODUCT);
		expect(row?.status).toBe("active");
		expect(row?.current_period_end).toBe(new Date("2026-08-01T00:00:00.000Z").getTime());
		expect(row?.revoked_at).toBeNull();
		expect(row?.billing_read_at).toBe(new Date("2026-07-15T00:00:00.000Z").getTime());
	});

	test("keeps a status the platform still reports, ended period and all", async () => {
		await models.subscriptions.sync("owner-1", entitlementState({ status: "canceled" }));

		let [row] = await models.subscriptions.query().all();
		expect(row?.status).toBe("canceled");
		expect(row?.revoked_at).toBeNull();
	});

	test("revokes a subscription the snapshot stopped listing, rather than deleting it", async () => {
		await models.subscriptions.sync("owner-1", entitlementState());

		let synced = await models.subscriptions.sync(
			"owner-1",
			emptyEntitlementState({ readAt: "2026-07-20T00:00:00.000Z" }),
		);

		expect(synced).toEqual({ applied: true, changed: true, entitled: false });

		let [row] = await models.subscriptions.query().all();
		expect(row?.status).toBe("revoked");
		expect(row?.revoked_at).toBe(new Date("2026-07-20T00:00:00.000Z").getTime());
	});

	test("is idempotent: a re-read updates the same row and reports no change", async () => {
		await models.subscriptions.sync("owner-1", entitlementState());

		expect(await models.subscriptions.sync("owner-1", entitlementState())).toEqual({
			applied: true,
			changed: false,
			entitled: true,
		});

		expect(await models.subscriptions.query().all()).toHaveLength(1);
	});

	test("applies a fresher snapshot", async () => {
		await models.subscriptions.sync("owner-1", entitlementState());

		expect(
			await models.subscriptions.sync(
				"owner-1",
				entitlementState({ status: "past_due", readAt: "2026-07-16T00:00:00.000Z" }),
			),
		).toEqual({ applied: true, changed: true, entitled: false });

		let [row] = await models.subscriptions.query().all();
		expect(row?.status).toBe("past_due");
	});

	test("refuses an older snapshot, so a slower read can't roll state back", async () => {
		await models.subscriptions.sync(
			"owner-1",
			entitlementState({ status: "past_due", readAt: "2026-07-16T00:00:00.000Z" }),
		);

		expect(await models.subscriptions.sync("owner-1", entitlementState())).toMatchObject({
			applied: false,
		});

		let [row] = await models.subscriptions.query().all();
		expect(row?.status).toBe("past_due");
		expect(await models.subscriptions.query().all()).toHaveLength(1);
	});

	test("records nothing for a product this app does not sell", async () => {
		expect(
			await models.subscriptions.sync("owner-1", entitlementState({ productSlug: "ebook" })),
		).toEqual({ applied: false, changed: false, entitled: false });

		expect(await models.subscriptions.query().all()).toHaveLength(0);
	});
});

describe("subscriptions.stateFor", () => {
	test("is unknown when the projection has never heard of the owner", async () => {
		expect(await models.subscriptions.stateFor("owner-1")).toBe("unknown");
		expect(await models.subscriptions.isActive("owner-1")).toBe(false);
	});

	test("is active when a recorded subscription is in an entitling status", async () => {
		await models.subscriptions.sync("owner-1", entitlementState({ status: "trialing" }));

		expect(await models.subscriptions.stateFor("owner-1")).toBe("active");
		expect(await models.subscriptions.isActive("owner-1")).toBe(true);
	});

	test("is inactive — not unknown — once a lapsed subscription is on record", async () => {
		await models.subscriptions.sync("owner-1", entitlementState({ status: "canceled" }));

		expect(await models.subscriptions.stateFor("owner-1")).toBe("inactive");
		expect(await models.subscriptions.isActive("owner-1")).toBe(false);
	});

	test("ignores another owner's subscription", async () => {
		await models.subscriptions.sync("owner-2", entitlementState());

		expect(await models.subscriptions.stateFor("owner-1")).toBe("unknown");
	});
});

describe("subscriptions.applyEntitlement", () => {
	test("unschedules every monitor type the owner's teams hold", async () => {
		let team = await createTeam(db, "owner-1");
		let monitor = await createMonitor(db, team.id);
		let tcp = await db.create(
			tcpMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "SSH",
				host: "example.com",
				port: 22,
				next_due_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);
		let dns = await db.create(
			dnsMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Apex",
				domain: "example.com",
				next_due_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);
		let flow = await db.create(
			flowMonitors,
			{
				id: generateUUID(),
				team_id: team.id,
				name: "Sign in",
				source: "",
				next_due_at: Date.now(),
			},
			{ touch: true, returnRow: true },
		);

		expect(await models.subscriptions.applyEntitlement("owner-1", false)).toBe(4);

		expect((await db.findOne(monitors, { where: { id: monitor.id } }))?.next_due_at).toBeNull();
		expect((await db.findOne(tcpMonitors, { where: { id: tcp.id } }))?.next_due_at).toBeNull();
		expect((await db.findOne(dnsMonitors, { where: { id: dns.id } }))?.next_due_at).toBeNull();
		expect((await db.findOne(flowMonitors, { where: { id: flow.id } }))?.next_due_at).toBeNull();
	});

	test("leaves another owner's monitors alone", async () => {
		let mine = await createTeam(db, "owner-1");
		let theirs = await createTeam(db, "owner-2");
		await createMonitor(db, mine.id);
		let other = await createMonitor(db, theirs.id);

		expect(await models.subscriptions.applyEntitlement("owner-1", false)).toBe(1);

		expect((await db.findOne(monitors, { where: { id: other.id } }))?.next_due_at).not.toBeNull();
	});

	test("reschedules only the monitors the user has enabled", async () => {
		let team = await createTeam(db, "owner-1");
		let enabled = await createMonitor(db, team.id, { next_due_at: null });
		let disabled = await createMonitor(db, team.id, { enabled_at: null, next_due_at: null });

		expect(await models.subscriptions.applyEntitlement("owner-1", true)).toBe(1);

		expect((await db.findOne(monitors, { where: { id: enabled.id } }))?.next_due_at).not.toBeNull();
		expect((await db.findOne(monitors, { where: { id: disabled.id } }))?.next_due_at).toBeNull();
	});

	test("skips rows already unscheduled, so a redelivered revoke writes nothing", async () => {
		let team = await createTeam(db, "owner-1");
		await createMonitor(db, team.id);

		expect(await models.subscriptions.applyEntitlement("owner-1", false)).toBe(1);
		expect(await models.subscriptions.applyEntitlement("owner-1", false)).toBe(0);
	});

	test("leaves an already-scheduled monitor's cadence where it is", async () => {
		let team = await createTeam(db, "owner-1");
		let dueAt = Date.now() + 30_000;
		let monitor = await createMonitor(db, team.id, { next_due_at: dueAt });

		expect(await models.subscriptions.applyEntitlement("owner-1", true)).toBe(0);

		expect((await db.findOne(monitors, { where: { id: monitor.id } }))?.next_due_at).toBe(dueAt);
	});
});

/**
 * Creating a monitor and turning one back on both ask for a schedule, so each kind is held to
 * the same rule through both: nothing is scheduled until the team's owner subscribes.
 */
describe("monitors of an owner who does not subscribe", () => {
	let kinds = {
		http: async (teamId: string) => {
			let created = unwrap(
				await models.monitors.create({
					team_id: teamId,
					author_id: "author-1",
					name: "Site",
					url: "https://example.com",
				}),
			);
			await models.monitors.update(created.id, { enabled_at: null });
			let resumed = unwrap(await models.monitors.update(created.id, { enabled_at: Date.now() }));
			return [created, resumed];
		},
		tcp: async (teamId: string) => {
			let created = unwrap(
				await models.tcpMonitors.create({ team_id: teamId, name: "DB", host: "db", port: 5432 }),
			);
			await models.tcpMonitors.update(created.id, { is_enabled: false });
			return [created, unwrap(await models.tcpMonitors.update(created.id, { is_enabled: true }))];
		},
		dns: async (teamId: string) => {
			let created = unwrap(
				await models.dnsMonitors.create({ team_id: teamId, name: "Zone", domain: "example.com" }),
			);
			await models.dnsMonitors.update(created.id, { is_enabled: false });
			return [created, unwrap(await models.dnsMonitors.update(created.id, { is_enabled: true }))];
		},
		flow: async (teamId: string) => {
			let created = unwrap(
				await models.flowMonitors.create({
					team_id: teamId,
					name: "Checkout",
					source: 'test("home", async () => {});',
				}),
			);
			await models.flowMonitors.update(created.id, { is_enabled: false });
			return [created, unwrap(await models.flowMonitors.update(created.id, { is_enabled: true }))];
		},
	};

	for (let [kind, createAndResume] of Object.entries(kinds)) {
		test(`leaves a new and a re-enabled ${kind} monitor waiting`, async () => {
			let team = await createTeam(db, "owner-1");

			let rows = await createAndResume(team.id);

			expect(rows.map((row) => row.next_due_at)).toEqual([null, null]);
			expect(await models.subscriptions.hasWaitingMonitors(team.id)).toBe(true);
		});

		test(`schedules a waiting ${kind} monitor once the owner subscribes`, async () => {
			let team = await createTeam(db, "owner-1");
			await createAndResume(team.id);

			expect(await models.subscriptions.applyEntitlement("owner-1", true)).toBe(1);
			expect(await models.subscriptions.hasWaitingMonitors(team.id)).toBe(false);
		});
	}

	test("waits for an owner whose subscription ended too", async () => {
		let team = await createTeam(db, "owner-1");
		await createRevokedSubscription(db, "owner-1");

		let rows = await kinds.http(team.id);

		expect(rows.map((row) => row.next_due_at)).toEqual([null, null]);
	});
});

describe("the sweep and unknown subscription state", () => {
	test("still claims a monitor whose owner's subscription state is unknown", async () => {
		let team = await createTeam(db, "owner-1");
		let monitor = await createMonitor(db, team.id, { next_due_at: Date.now() - 1000 });

		expect(await models.subscriptions.stateFor("owner-1")).toBe("unknown");
		expect(await models.subscriptions.query().all()).toHaveLength(0);

		let claimed = await claimDue(db, monitors, ["id"], Date.now());

		expect(claimed.map((row) => row.id)).toEqual([monitor.id]);
	});
});
