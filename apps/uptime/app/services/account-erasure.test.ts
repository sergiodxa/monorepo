/**
 * Tests the two halves of account erasure: the plan a person is shown before they confirm, and
 * the erasure itself.
 *
 * The cases that matter are the ones about teams — a shared one must stay standing for everybody
 * else, with a new owner when the old one leaves, and one the person has alone goes with them —
 * plus the ordering guarantee: a billing failure has to abort the whole thing with the data
 * still present, because the opposite leaves somebody billed for an account that no longer has
 * a billing page. Idempotence is asserted by running the erasure twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { Database } from "remix/data-table";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { describe, expect, test } from "vitest";

import type { SelectTeam } from "~/database/schema";

import { MONITORING_PRODUCT } from "~/app/initializers/billing";
import { eraseAccount, planAccountErasure } from "~/app/services/account-erasure";
import { createTestBilling, entitlementState } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { bindModels } from "~/app/test/models";
import {
	invites,
	memberships,
	monitors,
	subscriptions,
	supportVisits,
	teams,
	trialConversions,
	userPreferences,
} from "~/database/schema";

const SUBJECT = "subject-1";
const EMAIL = "ada@example.com";

/**
 * A platform that knows the subject. `subscribed` sells them the monitoring product, so the
 * cancellation the erasure performs has something real to end and its count means something.
 */
async function createBilling(subscribed = false) {
	let billing = createTestBilling();
	let customer = await unwrap(billing.customers.create({ email: EMAIL, externalId: SUBJECT }));

	if (subscribed) {
		let opened = await unwrap(
			billing.checkouts.create({ product: MONITORING_PRODUCT, customer: { id: customer.id } }),
		);
		await unwrap(billing.checkouts.finish(opened.id));
	}

	return billing;
}

/** A platform that cannot be read, which is the case the ordering exists for. */
async function createFailingBilling(): Promise<Billing> {
	let billing = await createBilling(true);

	billing.fail("subscriptions.list", "unknown");

	return billing;
}

async function createTeamRow(db: Database, overrides: Partial<SelectTeam> = {}) {
	return await db.create(
		teams,
		{
			id: generateUUID(),
			owner_id: SUBJECT,
			name: "Acme",
			slug: `acme-${generateUUID()}`,
			logo: null,
			...overrides,
		},
		{ touch: true, returnRow: true },
	);
}

async function addMember(
	db: Database,
	teamId: string,
	subjectId: string,
	role: "member" | "admin" = "admin",
	joinedAt: number = Date.now(),
) {
	return await db.create(
		memberships,
		{
			id: generateUUID(),
			created_at: joinedAt,
			updated_at: joinedAt,
			team_id: teamId,
			subject_id: subjectId,
			role,
		},
		{ returnRow: true },
	);
}

/** Adds an enabled monitor the subject made. */
async function addMonitor(db: Database, teamId: string) {
	return await db.create(
		monitors,
		{
			id: generateUUID(),
			team_id: teamId,
			author_id: SUBJECT,
			name: "Homepage",
			url: "https://example.com",
			enabled_at: Date.now(),
		},
		{ touch: true, returnRow: true },
	);
}

describe("planAccountErasure", () => {
	test("warns about nothing when the subject owns no team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { owner_id: "someone-else" });
		await addMember(db, team.id, SUBJECT, "member");
		await addMember(db, team.id, "someone-else", "admin");

		let plan = await planAccountErasure(bindModels(db), SUBJECT);

		expect(plan.ownedTeams).toHaveLength(0);
		expect(plan.joinedTeams).toHaveLength(1);
		expect(plan.joinedTeams[0]?.role).toBe("member");
	});

	/**
	 * The personal-team case, which is most accounts. It must not produce a warning: a
	 * confirmation that cries wolf every time teaches people to click through the one that
	 * matters.
	 */
	test("counts no others for an owned team nobody else joined", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT);

		let plan = await planAccountErasure(bindModels(db), SUBJECT);

		expect(plan.ownedTeams).toHaveLength(1);
		expect(plan.ownedTeams[0]?.otherMemberCount).toBe(0);
	});

	test("counts the other members of an owned team, excluding the subject, across every team", async () => {
		let { db } = createTestDatabase();
		let first = await createTeamRow(db, { name: "First" });
		let second = await createTeamRow(db, { name: "Second" });
		await addMember(db, first.id, SUBJECT);
		await addMember(db, first.id, "colleague-1", "member");
		await addMember(db, first.id, "colleague-2", "member");
		await addMember(db, second.id, SUBJECT);
		await addMember(db, second.id, "colleague-3", "admin");

		let plan = await planAccountErasure(bindModels(db), SUBJECT);

		let byName = new Map(plan.ownedTeams.map((team) => [team.name, team.otherMemberCount]));
		expect(byName.get("First")).toBe(2);
		expect(byName.get("Second")).toBe(1);
	});
});

describe("eraseAccount", () => {
	test("removes only the membership when the subject does not own the team, leaving it intact", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { owner_id: "owner-2" });
		await addMember(db, team.id, "owner-2", "admin");
		await addMember(db, team.id, SUBJECT, "member");
		let monitor = await db.create(
			monitors,
			{
				id: generateUUID(),
				team_id: team.id,
				author_id: "owner-2",
				name: "Homepage",
				url: "https://example.com",
			},
			{ touch: true, returnRow: true },
		);

		let result = await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);

		expect(isSuccess(result)).toBe(true);
		if (isSuccess(result)) {
			expect(result.data.teamsDeleted).toBe(0);
			expect(result.data.membershipsRemoved).toBe(1);
		}

		expect(await db.findOne(teams, { where: { id: team.id } })).not.toBeNull();
		expect(await db.findOne(monitors, { where: { id: monitor.id } })).not.toBeNull();
		expect(
			await db.findOne(memberships, { where: { team_id: team.id, subject_id: "owner-2" } }),
		).not.toBeNull();
		expect(
			await db.findOne(memberships, { where: { team_id: team.id, subject_id: SUBJECT } }),
		).toBeNull();
	});

	test("deletes an owned team nobody else is in, with its monitors and memberships", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT);
		await addMonitor(db, team.id);

		let result = await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);

		expect(unwrap(result)).toMatchObject({ teamsDeleted: 1, handedOverTeams: [] });
		expect(await db.findOne(teams, { where: { id: team.id } })).toBeNull();
		expect(await db.count(monitors, { where: { team_id: team.id } })).toBe(0);
		expect(await db.count(memberships, { where: { team_id: team.id } })).toBe(0);
	});

	test("hands a shared team to its longest-standing admin, with everything in it", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT, "admin", 1);
		await addMember(db, team.id, "member-old", "member", 2);
		await addMember(db, team.id, "admin-new", "admin", 4);
		await addMember(db, team.id, "admin-old", "admin", 3);
		let monitor = await addMonitor(db, team.id);

		let result = await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);

		expect(unwrap(result)).toMatchObject({
			teamsDeleted: 0,
			handedOverTeams: [
				{ name: team.name, slug: team.slug, newOwnerId: "admin-old", subscribed: false },
			],
		});
		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "admin-old" });
		expect(await db.find(monitors, monitor.id)).toMatchObject({ author_id: "admin-old" });
		expect(await db.count(memberships, { where: { team_id: team.id } })).toBe(3);
		expect(await db.count(memberships, { where: { subject_id: SUBJECT } })).toBe(0);
	});

	test("hands it to the longest-standing member, as an admin, when no admin is left", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT, "admin", 1);
		await addMember(db, team.id, "member-new", "member", 3);
		await addMember(db, team.id, "member-old", "member", 2);

		unwrap(await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL));

		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "member-old" });
		expect(
			await db.findOne(memberships, { where: { team_id: team.id, subject_id: "member-old" } }),
		).toMatchObject({ role: "admin" });
	});

	test("passes over somebody whose own account is about to be deleted", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT, "admin", 1);
		await addMember(db, team.id, "admin-leaving", "admin", 2);
		await addMember(db, team.id, "member-staying", "member", 3);
		await models.accountDeletions.enqueuePurged("admin-leaving");

		unwrap(await eraseAccount(models, await createBilling(), SUBJECT, EMAIL));

		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "member-staying" });
	});

	test("stops the scheduled checks of a team whose new owner does not subscribe", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT, "admin", 1);
		await addMember(db, team.id, "colleague-1", "member", 2);
		let monitor = await addMonitor(db, team.id);
		await db.update(monitors, monitor.id, { next_due_at: 1 });

		unwrap(await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL));

		expect(await db.find(monitors, monitor.id)).toMatchObject({
			enabled_at: expect.any(Number),
			next_due_at: null,
		});
	});

	test("keeps the checks running on the plan of a new owner who subscribes", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT, "admin", 1);
		await addMember(db, team.id, "colleague-1", "member", 2);
		await models.subscriptions.sync("colleague-1", entitlementState({ externalId: "colleague-1" }));
		let monitor = await addMonitor(db, team.id);

		let result = await eraseAccount(models, await createBilling(), SUBJECT, EMAIL);

		expect(unwrap(result).handedOverTeams).toMatchObject([{ subscribed: true }]);
		expect(await db.find(monitors, monitor.id)).toMatchObject({ next_due_at: expect.any(Number) });
	});

	test("ends the subject's live subscriptions and clears the local projection", async () => {
		let { db } = createTestDatabase();
		let billing = await createBilling(true);
		await bindModels(db).subscriptions.sync(SUBJECT, entitlementState({ externalId: SUBJECT }));

		let result = await eraseAccount(bindModels(db), billing, SUBJECT, EMAIL);

		expect(isSuccess(result)).toBe(true);
		if (isSuccess(result)) expect(result.data.subscriptionsRevoked).toBe(1);

		let left = await unwrap(
			billing.subscriptions.list({
				customer: { externalId: SUBJECT },
				status: ["active", "trialing"],
			}),
		);
		expect(left.items).toEqual([]);
		expect(await db.count(subscriptions, { where: { external_customer_id: SUBJECT } })).toBe(0);
	});

	/**
	 * The ordering guarantee, and the one case worth failing loudly over: deleting the data of
	 * somebody still being billed leaves them paying for teams that no longer exist, with no
	 * billing page left to cancel from.
	 */
	test("aborts with nothing deleted when the subscription cannot be cancelled", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, SUBJECT);
		await db.create(
			userPreferences,
			{ id: generateUUID(), subject_id: SUBJECT, preferred_language: "es" },
			{ touch: true, returnRow: true },
		);

		let result = await eraseAccount(bindModels(db), await createFailingBilling(), SUBJECT, EMAIL);

		expect(isFailure(result)).toBe(true);
		if (isFailure(result)) expect(result.error.message).toContain("Could not cancel billing");

		expect(await db.findOne(teams, { where: { id: team.id } })).not.toBeNull();
		expect(await db.count(memberships, { where: { subject_id: SUBJECT } })).toBe(1);
		expect(await db.count(userPreferences, { where: { subject_id: SUBJECT } })).toBe(1);
	});

	test("deletes the subject's preferences and the invitations mentioning them, in either direction", async () => {
		let { db } = createTestDatabase();
		let otherTeam = await createTeamRow(db, { owner_id: "owner-2" });
		await db.create(
			userPreferences,
			{ id: generateUUID(), subject_id: SUBJECT, preferred_language: "es" },
			{ touch: true, returnRow: true },
		);
		await db.create(
			invites,
			{
				id: generateUUID(),
				sender_id: "owner-2",
				team_id: otherTeam.id,
				email: EMAIL,
				accepted_at: null,
			},
			{ touch: true, returnRow: true },
		);
		await db.create(
			invites,
			{
				id: generateUUID(),
				sender_id: SUBJECT,
				team_id: otherTeam.id,
				email: "someone@example.com",
				accepted_at: null,
			},
			{ touch: true, returnRow: true },
		);

		await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);

		expect(await db.count(userPreferences, { where: { subject_id: SUBJECT } })).toBe(0);
		expect(await db.count(invites, { where: { email: EMAIL } })).toBe(0);
		expect(await db.count(invites, { where: { sender_id: SUBJECT } })).toBe(0);
	});

	test("forgets the trial lead behind the same address, and is unbothered when there is none", async () => {
		let { db } = createTestDatabase();
		unwrap(
			await bindModels(db).leads.upsertByEmail({ email: EMAIL, locale: "en", consented: false }),
		);

		await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);
		expect(await bindModels(db).leads.findByEmail(EMAIL)).toBeNull();

		let second = await eraseAccount(bindModels(db), await createBilling(), SUBJECT, EMAIL);
		expect(isSuccess(second)).toBe(true);
	});

	/**
	 * A failed sweep leaves the queued row in place, so tomorrow's run re-erases an account that
	 * is already half — or entirely — gone. Every step has to survive that.
	 */
	test("is idempotent: a second run over the same account is clean and does not throw", async () => {
		let { db } = createTestDatabase();
		let owned = await createTeamRow(db, { name: "Owned" });
		let joined = await createTeamRow(db, { name: "Joined", owner_id: "owner-2" });
		await addMember(db, owned.id, SUBJECT);
		await addMember(db, owned.id, "colleague-1", "member");
		await addMember(db, joined.id, SUBJECT, "member");
		await bindModels(db).subscriptions.sync(SUBJECT, entitlementState({ externalId: SUBJECT }));

		/** One platform across both runs, so the second really finds an already-ended account. */
		let billing = await createBilling(true);

		let first = await eraseAccount(bindModels(db), billing, SUBJECT, EMAIL);
		expect(isSuccess(first)).toBe(true);
		if (isSuccess(first)) expect(first.data.subscriptionsRevoked).toBe(1);

		let second = await eraseAccount(bindModels(db), billing, SUBJECT, EMAIL);

		expect(isSuccess(second)).toBe(true);
		if (isSuccess(second)) {
			expect(second.data.teamsDeleted).toBe(0);
			expect(second.data.membershipsRemoved).toBe(0);
			expect(second.data.subscriptionsRevoked).toBe(0);
			expect(second.data.handedOverTeams).toEqual([]);
		}

		expect(await db.find(teams, owned.id)).toMatchObject({ owner_id: "colleague-1" });
		expect(await db.find(teams, joined.id)).toMatchObject({ owner_id: "owner-2" });
	});
});

describe("eraseAccount, with no address given", () => {
	test("finds the person's address in billing, and forgets every trace of them", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);
		let now = Date.now();
		let team = await db.create(
			teams,
			{ id: generateUUID(), owner_id: "owner-2", name: "Beta", slug: "beta", logo: null },
			{ touch: true, returnRow: true },
		);
		for (let subject_id of ["owner-2", SUBJECT]) {
			await db.create(
				memberships,
				{ id: generateUUID(), team_id: team.id, subject_id, role: "member" },
				{ touch: true },
			);
		}
		let monitor = await db.create(
			monitors,
			{
				id: generateUUID(),
				team_id: team.id,
				author_id: SUBJECT,
				name: "Home",
				url: "https://beta.com",
			},
			{ touch: true, returnRow: true },
		);
		await db.create(
			invites,
			{ id: generateUUID(), team_id: team.id, sender_id: "owner-2", email: EMAIL },
			{ touch: true },
		);
		await db.create(
			trialConversions,
			{
				id: generateUUID(),
				owner_id: SUBJECT,
				lead_created_at: now,
				urls: "[]",
				signed_up_at: now,
			},
			{ touch: true },
		);
		for (let [subject_id, actor_id] of [
			[SUBJECT, "staff-1"],
			["owner-2", SUBJECT],
		] as const) {
			await models.supportVisits.open({
				id: generateUUID(),
				subject_id,
				actor_id,
				actor_name: "Grace",
				permissions: "",
				ends_at: now + 60_000,
			});
		}

		unwrap(await eraseAccount(models, await createBilling(), SUBJECT, null));

		expect(await db.find(monitors, monitor.id)).toMatchObject({ author_id: "owner-2" });
		expect(await db.findMany(invites)).toEqual([]);
		expect(await db.findMany(trialConversions)).toEqual([]);
		expect(await db.findMany(supportVisits)).toEqual([]);
		expect(await db.findMany(memberships)).toHaveLength(1);
	});

	test("erases someone billing never knew, and stops when billing cannot answer", async () => {
		let { db } = createTestDatabase();
		let models = bindModels(db);

		expect(isSuccess(await eraseAccount(models, createTestBilling(), SUBJECT, null))).toBe(true);
		expect(isFailure(await eraseAccount(models, await createFailingBilling(), SUBJECT, null))).toBe(
			true,
		);
	});
});
