/**
 * Tests for `findBillingProblem`, over an in-memory database seeded with the subscription
 * rows the billing sync writes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { generateUUID } from "@sdxc/uuid/v4";
import { describe, expect, test } from "vitest";

import { findBillingProblem } from "~/app/services/billing-problem";
import { createTestDatabase } from "~/app/test/db";
import { bindModels } from "~/app/test/models";
import { subscriptions } from "~/database/schema";

const OWNER = "owner-1";

const TEAM = { id: "team-1", owner_id: OWNER };

/** Records one subscription for {@link OWNER} in `status`, revoked when `revoked` is set. */
async function record(db: Database, status: string, revoked = false) {
	let now = Date.now();
	await db.create(subscriptions, {
		id: generateUUID(),
		created_at: now,
		updated_at: now,
		external_customer_id: OWNER,
		billing_subscription_id: generateUUID(),
		billing_product_slug: "monitoring",
		status,
		current_period_end: null,
		revoked_at: revoked ? now : null,
		billing_read_at: now,
	});
}

describe("findBillingProblem", () => {
	test("finds nothing for an owner with no recorded subscription", async () => {
		let { db } = createTestDatabase();
		expect(await findBillingProblem(bindModels(db), TEAM)).toBeNull();
	});

	test("reports a live past-due subscription", async () => {
		let { db } = createTestDatabase();
		await record(db, "past_due");
		expect(await findBillingProblem(bindModels(db), TEAM)).toBe("past_due");
	});

	test("finds nothing while another subscription still grants monitoring", async () => {
		let { db } = createTestDatabase();
		await record(db, "past_due");
		await record(db, "active");
		expect(await findBillingProblem(bindModels(db), TEAM)).toBeNull();
	});

	test("ignores a revoked past-due subscription", async () => {
		let { db } = createTestDatabase();
		await record(db, "past_due", true);
		expect(await findBillingProblem(bindModels(db), TEAM)).toBeNull();
	});

	test("finds nothing for an active subscription", async () => {
		let { db } = createTestDatabase();
		await record(db, "active");
		expect(await findBillingProblem(bindModels(db), TEAM)).toBeNull();
	});

	test.each(["never subscribed", "ended their subscription"])(
		"reports monitors waiting on an owner who %s",
		async (history) => {
			let { db } = createTestDatabase();
			let models = bindModels(db);
			if (history !== "never subscribed") await record(db, "active", true);
			await models.tcpMonitors.create({ team_id: TEAM.id, name: "DB", host: "db", port: 5432 });

			expect(await findBillingProblem(models, TEAM)).toBe("unsubscribed");
		},
	);

	test("stays quiet about a monitor its team paused", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		await models.tcpMonitors.create({
			team_id: TEAM.id,
			name: "DB",
			host: "db",
			port: 5432,
			is_enabled: false,
		});

		expect(await findBillingProblem(models, TEAM)).toBeNull();
	});
});
