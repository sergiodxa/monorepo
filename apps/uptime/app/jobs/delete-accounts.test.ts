/**
 * Unit tests for the `deleteAccounts` job.
 *
 * The queued row is the only state: it survives a billing or transport failure so tomorrow's
 * run can retry, and clears once the data is deleted and the confirmation is sent. A refused
 * member notice still lets the deletion finish for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ManagementClient } from "@sdxc/auth/management-client";
import type { NormalizedMessage, Transport } from "@sdxc/mail";
import type { Database } from "remix/data-table";

import {
	ManagementError,
	ManagementErrorCode,
	SubjectNotFoundError,
} from "@sdxc/auth/management-client";
import { Database as JobDatabase } from "@sdxc/database-middleware";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { isComposedEmail, MailError } from "@sdxc/mail";
import { MemoryTransport } from "@sdxc/mail/memory";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { SelectTeam } from "~/database/schema";

import emails from "~/app/emails";
import { MONITORING_PRODUCT } from "~/app/initializers/billing";
import jobs from "~/app/jobs";
import { Admin as JobAdmin } from "~/app/jobs/middleware/admin";
import { createTestBilling } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { testMailer } from "~/app/test/mail";
import { bindModels, publishModels } from "~/app/test/models";
import { memberships, monitors, teams } from "~/database/schema";

let transport = new MemoryTransport();

/**
 * Addresses the fake provider can produce, by subject id. A subject with no entry is one the
 * provider holds no record for, which is how the "notify everybody you could" rule is exercised.
 */
let addresses = new Map<string, string>();

/** Whether the fake provider honours this app's credentials at all. */
let authenticates = true;

/** A transport that accepts nothing, for the cases about what a failed send must not do. */
class RefusingTransport implements Transport {
	async send() {
		return failure(new MailError("provider unavailable"));
	}
}

/**
 * A transport that records everything but rejects the messages a predicate picks out, so a member
 * notice can fail while the account holder's confirmation still goes through.
 */
class SelectiveTransport implements Transport {
	messages: NormalizedMessage[] = [];
	#refuses: (message: NormalizedMessage) => boolean;

	constructor(refuses: (message: NormalizedMessage) => boolean) {
		this.#refuses = refuses;
	}

	async send(message: NormalizedMessage) {
		this.messages.push(message);
		if (this.#refuses(message)) return failure(new MailError("provider unavailable"));
		return success({ messageId: message.messageId });
	}
}

/**
 * The identity provider as this job sees it: one profile lookup per new owner,
 * answering only for the addresses a test seeded, or — with `authenticates` off — the
 * refusal a later run could survive.
 */
function fakeAdmin(): ManagementClient {
	return {
		fetchSubjectById: async (subjectId: string) => {
			if (!authenticates) {
				return failure(
					new ManagementError("client_credentials rejected", {
						code: ManagementErrorCode.Unauthorized,
						status: 401,
					}),
				);
			}

			let email = addresses.get(subjectId);
			if (!email) return failure(new SubjectNotFoundError(subjectId));

			return success({
				id: subjectId,
				createdAt: new Date("2026-01-01T00:00:00Z"),
				updatedAt: new Date("2026-01-01T00:00:00Z"),
				displayName: `User ${subjectId}`,
				avatar: "",
				role: "user",
				username: subjectId,
				emailAddress: email,
			});
		},
	} as unknown as ManagementClient;
}

/** The addresses every `teams.handedOver` email this run produced was sent to. */
function notifiedAddresses(messages: readonly NormalizedMessage[]) {
	return messages
		.filter((message) => isComposedEmail(message.email, emails.teams.handedOver))
		.flatMap((message) => message.to.map((address) => address.email))
		.sort();
}

/**
 * A platform that really bills, with the two calls a cancellation makes watched: the sweep
 * reads it through the module the job imports, so the assertions are about what the erasure
 * actually did to it rather than about a double's call log.
 */
let billing = createTestBilling();
let realList = billing.subscriptions.list.bind(billing.subscriptions);
let listMock = vi.spyOn(billing.subscriptions, "list");
let cancelMock = vi.spyOn(billing.subscriptions, "cancel");

/** The job runs with no request behind it, so it reads the platform from this module. */
let realBillingModule = await import("~/app/initializers/billing");

vi.doMock("~/app/initializers/billing", () => ({ ...realBillingModule, polar: billing }));

let { default: deleteAccounts } = await import("~/app/jobs/delete-accounts");

/** A subscription `subjectId` holds, sold the way a completed checkout sells it. */
async function sell(subjectId: string): Promise<void> {
	let existing = await billing.customers.find({ externalId: subjectId });
	let customerId = isFailure(existing)
		? (
				await unwrap(
					billing.customers.create({ email: `${subjectId}@example.com`, externalId: subjectId }),
				)
			).id
		: existing.data.id;

	let opened = await unwrap(
		billing.checkouts.create({ product: MONITORING_PRODUCT, customer: { id: customerId } }),
	);
	await unwrap(billing.checkouts.finish(opened.id));
}

/** How many subscriptions `subjectId` still holds, which is what an erasure has to leave at zero. */
async function heldSubscriptions(subjectId: string): Promise<number> {
	let listed = await unwrap(
		realList({
			customer: { externalId: subjectId },
			product: MONITORING_PRODUCT,
			status: ["active", "trialing"],
		}),
	);

	return listed.items.length;
}

async function runJob(db: Database, mailTransport: Transport = transport) {
	let record: Record<string, unknown> = {};
	let log = new Log({ kind: "job", sink: (emitted) => void (record = emitted) });
	let ctx = createJobContext(jobs.deleteAccounts, { id: "message-1", attempts: 1, log });
	ctx.set(JobDatabase, db, { property: "db" });
	publishModels(ctx, db);
	ctx.set(CurrentMailer, testMailer(mailTransport), { property: "email" });
	ctx.set(JobAdmin, fakeAdmin(), { property: "admin" });

	await deleteAccounts(ctx);
	log.emit();
	return record;
}

/** One breadcrumb the run left, for the assertions that read a note's own fields. */
function noteOf(record: Record<string, unknown>, name: string): Log.Note | undefined {
	return (record.notes as Log.Note[] | undefined)?.find((note) => note.name === name);
}

async function createTeamRow(db: Database, overrides: Partial<SelectTeam> = {}) {
	return await db.create(
		teams,
		{
			id: generateUUID(),
			owner_id: "subject-1",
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
) {
	return await db.create(
		memberships,
		{ id: generateUUID(), team_id: teamId, subject_id: subjectId, role },
		{ touch: true, returnRow: true },
	);
}

beforeEach(() => {
	transport = new MemoryTransport();
	addresses = new Map();
	authenticates = true;
	listMock.mockClear();
	cancelMock.mockClear();
	billing.heal();
});

describe("deleteAccounts", () => {
	test("does nothing at all when the queue is empty", async () => {
		let { db } = createTestDatabase();
		let record = await runJob(db);

		expect(listMock).not.toHaveBeenCalled();
		expect(transport.messages).toHaveLength(0);
		expect(record).toMatchObject({
			"accounts.total": 0,
			"accounts.deleted": 0,
			"accounts.failed": 0,
		});
	});

	test("erases a queued account, mails the confirmation, and only then drops the request", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await db.create(
			monitors,
			{
				id: generateUUID(),
				team_id: team.id,
				author_id: "subject-1",
				name: "Homepage",
				url: "https://example.com",
			},
			{ touch: true, returnRow: true },
		);
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");
		await sell("subject-1");

		let record = await runJob(db);

		expect(cancelMock).toHaveBeenCalledTimes(1);
		expect(await heldSubscriptions("subject-1")).toBe(0);
		expect(await db.findOne(teams, { where: { id: team.id } })).toBeNull();
		expect(await db.count(memberships, { where: { team_id: team.id } })).toBe(0);
		expect(await db.count(monitors, { where: { team_id: team.id } })).toBe(0);

		expect(transport.messages).toHaveLength(1);
		expect(transport.messages[0]?.subject).toBe("Your Uptime account has been deleted");

		/** The request is gone, which is the only thing that says "finished". */
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();

		expect(record).toMatchObject({
			"accounts.total": 1,
			"accounts.deleted": 1,
			"accounts.failed": 0,
		});
		expect(noteOf(record, "accounts.deleted")).toMatchObject({
			"subject.id": "subject-1",
			teams_deleted: 1,
			subscriptions_revoked: 1,
		});
	});

	test("leaves a non-owner's teams standing and removes only their membership", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { owner_id: "owner-2" });
		await addMember(db, team.id, "owner-2");
		await addMember(db, team.id, "subject-1", "member");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db);

		expect(await db.findOne(teams, { where: { id: team.id } })).not.toBeNull();
		expect(
			await db.findOne(memberships, { where: { team_id: team.id, subject_id: "owner-2" } }),
		).not.toBeNull();
		expect(
			await db.findOne(memberships, { where: { team_id: team.id, subject_id: "subject-1" } }),
		).toBeNull();
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();
	});

	/**
	 * The ordering guarantee, seen from the sweep: nothing may be deleted for somebody whose
	 * subscription is still live, because they would keep paying with no billing page left.
	 */
	test("keeps the request and deletes nothing when billing cannot be cancelled", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		billing.fail("subscriptions.list");

		let record = await runJob(db);

		expect(await db.findOne(teams, { where: { id: team.id } })).not.toBeNull();
		expect(await db.count(memberships, { where: { subject_id: "subject-1" } })).toBe(1);
		expect(transport.messages).toHaveLength(0);
		/** Still queued, which is the retry: tomorrow's run tries again. */
		expect(
			await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" }),
		).not.toBeNull();

		expect(record).toMatchObject({ "accounts.deleted": 0, "accounts.failed": 1 });
		expect(noteOf(record, "accounts.erasure_failed")?.["subject.id"]).toBe("subject-1");
	});

	test("keeps the request when the confirmation cannot be sent, even though the data is gone", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db, new RefusingTransport());

		expect(await db.findOne(teams, { where: { id: team.id } })).toBeNull();
		/** The row is the only copy of the address, so it has to outlive a refused send. */
		expect(
			await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" }),
		).not.toBeNull();
	});

	/**
	 * Directly the state the previous test leaves behind: an account whose data is gone and whose
	 * request is still queued. The re-run must mail and finish rather than throw on rows that are
	 * no longer there.
	 */
	test("re-running over a half-erased account completes it instead of failing", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db, new RefusingTransport());
		expect(
			await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" }),
		).not.toBeNull();

		cancelMock.mockClear();
		await runJob(db);

		/** The first run already ended the billing, so this one finds nothing left to cancel. */
		expect(cancelMock).not.toHaveBeenCalled();
		expect(transport.messages).toHaveLength(1);
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();
	});

	test("running the sweep twice over the same account is clean the second time", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db);
		expect(transport.messages).toHaveLength(1);

		/** The queue is empty now, so the second run finds nothing and mails nothing. */
		await runJob(db);

		expect(transport.messages).toHaveLength(1);
		expect(await db.count(teams, { where: { id: team.id } })).toBe(0);
	});

	test("mails a shared team's new owner alone, with where to subscribe", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { name: "Acme" });
		await addMember(db, team.id, "subject-1");
		await addMember(db, team.id, "colleague-1", "member");
		await addMember(db, team.id, "colleague-2", "admin");
		/** Seeded so who is left out follows from the rule, independent of address resolution. */
		addresses.set("subject-1", "ada@example.com");
		addresses.set("colleague-1", "one@example.com");
		addresses.set("colleague-2", "two@example.com");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		let record = await runJob(db);

		expect(notifiedAddresses(transport.messages)).toEqual(["two@example.com"]);
		let notice = transport.find((message) =>
			isComposedEmail(message.email, emails.teams.handedOver),
		);
		expect(notice?.subject).toBe("Acme on Uptime is now yours");
		expect(notice?.text).toContain(`https://uptime.sergiodxa.com/app/${team.slug}/checkout`);
		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "colleague-2" });
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();
		expect(noteOf(record, "accounts.deleted")).toMatchObject({
			teams_deleted: 0,
			teams_handed_over: 1,
		});
	});

	test("notifies nobody for a team the deleted account was the only member of", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		addresses.set("subject-1", "ada@example.com");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db);

		expect(notifiedAddresses(transport.messages)).toEqual([]);
		expect(transport.messages).toHaveLength(1);
	});

	test("notifies nobody when the deleted account owned no team", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db, { owner_id: "owner-2" });
		await addMember(db, team.id, "owner-2");
		await addMember(db, team.id, "subject-1", "member");
		await addMember(db, team.id, "colleague-1", "member");
		addresses.set("owner-2", "owner@example.com");
		addresses.set("colleague-1", "one@example.com");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db);

		/** The team survives, so nobody lost anything and nobody is told anything. */
		expect(notifiedAddresses(transport.messages)).toEqual([]);
		expect(transport.messages).toHaveLength(1);
	});

	test("skips a new owner the identity provider cannot resolve and still mails the rest", async () => {
		let { db } = createTestDatabase();
		let first = await createTeamRow(db);
		let second = await createTeamRow(db);
		await addMember(db, first.id, "subject-1");
		await addMember(db, first.id, "colleague-1", "member");
		await addMember(db, second.id, "subject-1");
		await addMember(db, second.id, "colleague-2", "member");
		/** No address for colleague-1: the auth server refuses that subject. */
		addresses.set("colleague-2", "two@example.com");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		let record = await runJob(db);

		expect(notifiedAddresses(transport.messages)).toEqual(["two@example.com"]);
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();

		expect(noteOf(record, "accounts.new_owner_profile_missing")?.["subject.id"]).toBe(
			"colleague-1",
		);
		expect(noteOf(record, "accounts.new_owners_notified")).toMatchObject({ teams: 2, notified: 1 });
	});

	test("finishes the deletion when the provider refuses this app's credentials", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await addMember(db, team.id, "colleague-1", "member");
		addresses.set("colleague-1", "one@example.com");
		authenticates = false;
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		await runJob(db);

		expect(notifiedAddresses(transport.messages)).toEqual([]);
		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "colleague-1" });
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();
	});

	/**
	 * By the time a notice is sent the team has changed hands, so keeping the row to retry it
	 * would strand a deleted person's request over somebody else's bounce — and tomorrow's run
	 * could not resend it anyway, with nothing left to say the team was ever theirs.
	 */
	test("a new owner notice the transport refuses does not keep the request queued", async () => {
		let { db } = createTestDatabase();
		let team = await createTeamRow(db);
		await addMember(db, team.id, "subject-1");
		await addMember(db, team.id, "colleague-1", "member");
		addresses.set("colleague-1", "one@example.com");
		await bindModels(db).accountDeletions.enqueue("subject-1", "ada@example.com");

		let selective = new SelectiveTransport((message) =>
			isComposedEmail(message.email, emails.teams.handedOver),
		);
		let record = await runJob(db, selective);

		expect(notifiedAddresses(selective.messages)).toEqual(["one@example.com"]);
		expect(await db.find(teams, team.id)).toMatchObject({ owner_id: "colleague-1" });
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" })).toBeNull();

		expect(noteOf(record, "accounts.new_owner_email_failed")?.["subject.id"]).toBe("colleague-1");
		expect(record).toMatchObject({ "accounts.deleted": 1, "accounts.failed": 0 });
	});

	test("one failing request does not stop the others in the queue", async () => {
		let { db } = createTestDatabase();
		let first = await createTeamRow(db, { owner_id: "subject-1", name: "First" });
		let second = await createTeamRow(db, { owner_id: "subject-2", name: "Second" });
		await addMember(db, first.id, "subject-1");
		await addMember(db, second.id, "subject-2");
		await bindModels(db).accountDeletions.enqueue("subject-1", "one@example.com", 1_000);
		await bindModels(db).accountDeletions.enqueue("subject-2", "two@example.com", 2_000);

		/**
		 * Only the first subject holds a subscription, so refusing cancellation fails that
		 * request alone and the run has to carry on to the second.
		 */
		await sell("subject-1");
		billing.fail("subscriptions.cancel");

		let record = await runJob(db);

		expect(await db.findOne(teams, { where: { id: first.id } })).not.toBeNull();
		expect(
			await bindModels(db).accountDeletions.findBy({ subject_id: "subject-1" }),
		).not.toBeNull();

		expect(await db.findOne(teams, { where: { id: second.id } })).toBeNull();
		expect(await bindModels(db).accountDeletions.findBy({ subject_id: "subject-2" })).toBeNull();

		expect(record).toMatchObject({
			"accounts.total": 2,
			"accounts.deleted": 1,
			"accounts.failed": 1,
		});
	});

	describe("an account the identity provider deleted", () => {
		test("is erased with no second confirmation", async () => {
			let { db } = createTestDatabase();
			let models = bindModels(db);
			let alone = await createTeamRow(db);
			await addMember(db, alone.id, "subject-1");
			await models.accountDeletions.enqueuePurged("subject-1");

			await runJob(db);

			expect(await db.find(teams, alone.id)).toBeNull();
			expect(transport.messages).toHaveLength(0);
			expect(await models.accountDeletions.listPending()).toEqual([]);
		});

		test("hands over its shared teams, as a deletion asked for here does", async () => {
			let { db } = createTestDatabase();
			let models = bindModels(db);
			let shared = await createTeamRow(db);
			await addMember(db, shared.id, "subject-1");
			await addMember(db, shared.id, "subject-2", "member");
			addresses.set("subject-2", "two@example.com");
			await sell("subject-1");
			await models.accountDeletions.enqueuePurged("subject-1");

			await runJob(db);

			expect(await db.find(teams, shared.id)).toMatchObject({ owner_id: "subject-2" });
			expect(await heldSubscriptions("subject-1")).toBe(0);
			expect(notifiedAddresses(transport.messages)).toEqual(["two@example.com"]);
			expect(await models.accountDeletions.listPending()).toEqual([]);
		});
	});
});
