/**
 * A deleted account from the notice to the last row, inside workerd: the router is sent what the
 * identity provider sends, and the erasure runs over the real `USER`, `FEED`, `PLATFORM_DB` and
 * KV bindings. The payment platform is the in-memory provider, so a cancellation is one it made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MemoryBilling as Memory } from "@sdxc/billing/providers/memory";

import { BillingError } from "@sdxc/billing";
import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { failure, isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env, runInDurableObject } from "cloudflare:test";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { TIER_PRODUCTS } from "~/app/services/entitlement";
import {
	createTestProvider,
	epoch,
	PROVIDER_ISSUER,
	PROVIDER_ORIGIN,
	TEST_CLIENT_ID,
} from "~/app/test/provider";
import feedsSql from "~/database/catalog-migrations/0001-feeds.sql?raw";
import billingSql from "~/database/catalog-migrations/0002-billing.sql?raw";
import supportVisitsSql from "~/database/catalog-migrations/0003-support-visits.sql?raw";
import accountDeletionsSql from "~/database/catalog-migrations/0004-account-deletions.sql?raw";

const PURGED = "https://schemas.openid.net/secevent/risc/event-type/account-purged";
/** The catalog's tables that can name a person, the record of their deletion aside. */
const PERSONAL_TABLES = [
	"billing_customers",
	"subscriptions",
	"billing_webhook_deliveries",
	"support_visits",
];

const ENDPOINT = "https://reader.test/.well-known/security-events";

/** Every job the endpoint asked for, and whether the queue takes the next one. */
let queue = { sent: [] as unknown[], refuses: false };

/** The payment platform, and what its next calls answer instead of working. */
let billing: Memory;
let broken = { cancel: false };

vi.doMock("~/app/initializers/billing", () => ({
	CONNECTION: "polar",
	polar: {
		entitlements: { of: (customer: never) => billing.entitlements.of(customer) },
		subscriptions: {
			list: (query: never) => billing.subscriptions.list(query),
			async cancel(id: string) {
				if (!broken.cancel) return await billing.subscriptions.cancel(id);
				return failure(new BillingError("down", { code: "unknown", connection: "polar" }));
			},
		},
	},
	failureFields: (error: unknown) => ({ reason: String(error) }),
}));
vi.doMock("~/app/initializers/dispatcher", () => ({
	dispatcher: {
		async enqueue(_job: unknown, input: unknown) {
			if (queue.refuses) throw new Error("the queue is down");
			queue.sent.push(input);
		},
	},
}));

(env as { CLIENT_ID?: string }).CLIENT_ID = TEST_CLIENT_ID;

/** The Worker this pool boots has loaded these modules already, with the real platform in them. */
vi.resetModules();

let { createWebRouter } = await import("~/app/initializers/router");
let { eraseAccount, eraseDeletedAccounts } = await import("~/app/services/account-erasure");
let { syncCustomer } = await import("~/app/services/billing-sync");
let { userStore } = await import("~/app/models/user-store");
let registry = await import("~/app/models/registry");

let router = createWebRouter({ kv: env.KV, cookieSecret: "test", secure: false });
let provider = await createTestProvider();
let server = setupServer(...provider.handlers);

/** Applies one shipped migration through D1's `exec`, which reads a statement per line. */
async function apply(schema: string): Promise<void> {
	let statements = schema
		.split("\n")
		.filter((line) => !line.trimStart().startsWith("--"))
		.join(" ")
		.split(";")
		.map((statement) => statement.trim())
		.filter((statement) => statement !== "");
	for (let statement of statements) await env.PLATFORM_DB.exec(`${statement};`);
}

beforeAll(async () => {
	server.listen({ onUnhandledRequest: "error" });
	await apply(feedsSql);
	await apply(billingSql);
	await apply(supportVisitsSql);
	await apply(accountDeletionsSql);
});

beforeEach(() => {
	queue.sent = [];
	queue.refuses = false;
	broken.cancel = false;
	billing = new MemoryBilling({
		connection: "polar",
		webhookSecret: "cmVhZGVyLWJpbGxpbmctd2ViaG9vay1zZWNyZXQ",
		catalog: { [TIER_PRODUCTS.paid]: { amount: 500, interval: "month" } },
	});
});

afterEach(async () => {
	server.resetHandlers();
	/** The in-memory platform numbers its customers from one again in every test. */
	for (let table of [...PERSONAL_TABLES, "account_deletions"]) {
		await env.PLATFORM_DB.exec(`DELETE FROM ${table}`);
	}
});
afterAll(() => server.close());

/** The claims of a genuine notice about one person, with a test's changes over them. */
function claims(subject: string, changes: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		iss: PROVIDER_ISSUER,
		aud: TEST_CLIENT_ID,
		jti: generateUUID(),
		sub_id: { format: "iss_sub", iss: PROVIDER_ISSUER, sub: subject },
		events: { [PURGED]: {} },
		...changes,
	};
}

/** Posts a token as the provider's server does: no cookie, and an origin that is not ours. */
async function push(token: string): Promise<Response> {
	return await router.fetch(
		new Request(ENDPOINT, {
			method: "POST",
			headers: { "Content-Type": "application/secevent+jwt", Origin: PROVIDER_ORIGIN },
			body: token,
		}),
	);
}

/** Signs and posts a notice of the security-event type. */
async function notify(subject: string, changes?: Record<string, unknown>, signer = provider) {
	return await push(await signer.sign(claims(subject, changes), "secevent+jwt"));
}

/** A person no other test uses, since a Durable Object keeps its rows for the whole run. */
function person(): string {
	return `sub-${generateUUID()}`;
}

/** A reader with a plan, a feed, a visit on each side of them, and a delivery naming them. */
async function reader(feedUrl: string): Promise<{ subject: string; feedId: string }> {
	let subject = person();
	server.use(
		http.get(feedUrl, () =>
			HttpResponse.xml(
				`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>News</title><link>https://example.com</link><description>News</description><item><guid isPermaLink="false">1</guid><title>One</title><link>https://example.com/1</link><description>One</description><pubDate>Tue, 01 Sep 2026 00:00:00 GMT</pubDate></item></channel></rss>`,
			),
		),
	);

	await userStore(subject).ensureUser(subject, "ada@example.com");
	let followed = await userStore(subject).followFeed(feedUrl);
	if (!followed.ok) throw new Error(`following failed: ${followed.reason}`);

	let customer = await billing.customers.create({
		email: `${subject}@example.com`,
		externalId: subject,
	});
	if (isFailure(customer)) throw customer.error;
	let checkout = await billing.checkouts.create({
		product: TIER_PRODUCTS.paid,
		customer: { id: customer.data.id },
	});
	if (isFailure(checkout)) throw checkout.error;
	await billing.checkouts.finish(checkout.data.id);
	await syncCustomer(customer.data.id, "webhook");
	await registry.deliveries.record({
		id: `delivery-${subject}`,
		type: "order.paid",
		payload: JSON.stringify({ customer_id: customer.data.id }),
		valid: true,
		processed: true,
	});
	for (let side of ["subject_id", "actor_id"]) {
		await registry.openSupportVisit({
			id: generateUUID(),
			subject_id: "somebody",
			actor_id: "somebody",
			[side]: subject,
			actor_name: "Grace",
			permissions: "posts:read",
			ends_at: Date.now() + 60_000,
		});
	}

	return { subject, feedId: followed.feed.feedId };
}

/** Rows of every catalog table whose text names the person, the record of the deletion aside. */
async function mentions(subject: string): Promise<string[]> {
	let found: string[] = [];
	for (let table of PERSONAL_TABLES) {
		let { results } = await env.PLATFORM_DB.prepare(`SELECT * FROM ${table}`).all();
		if (JSON.stringify(results).includes(subject)) found.push(table);
	}
	return found;
}

/** How many tables the person's object holds, which is none once it is erased. */
async function tablesOf(subject: string): Promise<number> {
	return await runInDurableObject(
		userStore(subject),
		(_instance, state) =>
			state.storage.sql
				.exec(
					"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf%' ESCAPE '\\'",
				)
				.toArray().length,
	);
}

/** Whether a feed still counts the person among the ones it reaches. */
async function follows(feedId: string, subject: string): Promise<boolean> {
	return await runInDurableObject(env.FEED.getByName(feedId), (_instance, state) =>
		JSON.stringify(state.storage.sql.exec("SELECT * FROM subscribers").toArray()).includes(subject),
	);
}

describe("an account-purged notice", () => {
	test("is refused past the size any notice has", async () => {
		let declared = new Request(ENDPOINT, {
			method: "POST",
			headers: { "Content-Type": "application/secevent+jwt", "Content-Length": "16385" },
			body: "a",
		});
		expect((await router.fetch(declared)).status).toBe(413);
	});

	/** First in the file, since the provider's keys stay cached from the first time they load. */
	test("is asked for again while the provider's keys cannot be read", async () => {
		server.use(
			http.get(`${PROVIDER_ORIGIN}/.well-known/jwks.json`, () =>
				HttpResponse.json(null, { status: 500 }),
			),
		);

		expect((await push("")).status).toBe(400);
		expect((await notify(person())).status).toBe(503);
		expect(await registry.pendingAccountDeletions()).toEqual([]);
	});

	test("is on record and queued before it is answered, however often it is sent", async () => {
		let subject = person();
		let response = await notify(subject);
		expect(response.status).toBe(202);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect((await notify(subject)).status).toBe(202);

		expect(await registry.pendingAccountDeletions()).toMatchObject([{ subject, erased_at: null }]);
		expect(queue.sent).toEqual([{ subject }, { subject }]);
	});

	test("is accepted while the queue is down, since the record is what counts", async () => {
		queue.refuses = true;
		let subject = person();

		expect((await notify(subject)).status).toBe(202);
		expect(await registry.pendingAccountDeletions()).toMatchObject([{ subject }]);
	});

	test.each([
		["for another app", { aud: "client-2" }],
		["from another issuer", { iss: "https://evil.example" }],
		["about another issuer's subject", { sub_id: { format: "iss_sub", iss: "x", sub: "p" } }],
		["naming nobody", { sub_id: undefined }],
		["naming an address", { sub_id: { format: "email", email: "ada@example.com" } }],
		["without an event", { events: {} }],
		["that expires, as a sign-in token does", { exp: epoch(600) }],
	])("%s is refused", async (_, changes) => {
		let response = await notify(person(), changes);

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ err: "invalid_request" });
		expect(await registry.pendingAccountDeletions()).toEqual([]);
	});

	test("is refused when tampered with, signed by another key, or of another kind", async () => {
		let subject = person();
		let genuine = await provider.sign(claims(subject), "secevent+jwt");
		let forged = await provider.sign(claims(person()), "secevent+jwt");
		let [header, , signature] = genuine.split(".");
		let tampered = [header, forged.split(".")[1], signature].join(".");

		expect((await push(tampered)).status).toBe(400);
		expect((await notify(subject, {}, await createTestProvider())).status).toBe(400);
		expect((await push(await provider.sign(claims(subject)))).status).toBe(400);
		expect(await registry.pendingAccountDeletions()).toEqual([]);
	});

	test("of another event is accepted and deletes nothing", async () => {
		let response = await notify(person(), {
			events: { "https://schemas.openid.net/secevent/risc/event-type/sessions-revoked": {} },
		});

		expect(response.status).toBe(202);
		expect(await registry.pendingAccountDeletions()).toEqual([]);
	});

	test("is never checked against a missing client id", async () => {
		(env as { CLIENT_ID?: string }).CLIENT_ID = "";
		let response = await notify(person(), { aud: "client-2" });
		(env as { CLIENT_ID?: string }).CLIENT_ID = TEST_CLIENT_ID;

		expect(response.status).toBe(503);
		expect(await registry.pendingAccountDeletions()).toEqual([]);
	});
});

describe("erasing an account", () => {
	test("leaves nothing of the person, and everything of everybody else", async () => {
		let url = `https://${generateUUID()}.example.com/feed.xml`;
		let gone = await reader(url);
		let stays = await reader(url);
		await registry.requestAccountDeletion(gone.subject);

		await eraseAccount(gone.subject);

		expect(await mentions(gone.subject)).toEqual([]);
		expect(await tablesOf(gone.subject)).toBe(0);
		expect(await follows(gone.feedId, gone.subject)).toBe(false);
		expect(await registry.deliveries.find(`delivery-${gone.subject}`)).toBeNull();
		let held = await billing.subscriptions.list({
			customer: { externalId: gone.subject },
			status: ["active"],
		});
		expect(!isFailure(held) && held.data.items).toEqual([]);

		expect((await mentions(stays.subject)).length).toBe(4);
		expect(await userStore(stays.subject).listFeeds()).toHaveLength(1);
		expect(await follows(stays.feedId, stays.subject)).toBe(true);
		let kept = await billing.subscriptions.list({
			customer: { externalId: stays.subject },
			status: ["active"],
		});
		expect(!isFailure(kept) && kept.data.items).toHaveLength(1);
	});

	test("deletes nothing while the subscription cannot be cancelled, and finishes later", async () => {
		let { subject } = await reader(`https://${generateUUID()}.example.com/feed.xml`);
		await registry.requestAccountDeletion(subject);
		broken.cancel = true;

		await expect(eraseAccount(subject)).rejects.toThrow("down");
		expect(await eraseDeletedAccounts()).toEqual({ accounts: 1, failed: 1 });
		expect((await mentions(subject)).length).toBe(4);
		expect(await userStore(subject).hasReader()).toBe(true);

		broken.cancel = false;
		expect(await eraseDeletedAccounts()).toEqual({ accounts: 1, failed: 0 });
		expect(await mentions(subject)).toEqual([]);
		expect(await registry.findAccountDeletion(subject)).toMatchObject({
			erased_at: expect.any(Number),
		});
	});

	test("is repeated once the platform has spoken, and then the person is forgotten", async () => {
		let subject = person();
		await registry.requestAccountDeletion(subject);
		await eraseAccount(subject);
		await registry.deliveries.record({
			id: `late-${subject}`,
			type: "subscription.canceled",
			payload: JSON.stringify({ customer: { external_id: subject } }),
			valid: true,
			processed: true,
		});

		await eraseDeletedAccounts();
		expect(await registry.deliveries.find(`late-${subject}`)).toBeNull();
		expect(await registry.findAccountDeletion(subject)).not.toBeNull();

		await registry.markAccountErased(subject, Date.now() - 2 * 60 * 60 * 1000);
		await eraseDeletedAccounts();
		expect(await registry.findAccountDeletion(subject)).toBeNull();
	});

	test("is not undone by what the platform says afterwards", async () => {
		let { subject } = await reader(`https://${generateUUID()}.example.com/feed.xml`);
		let customer = await registry.findBillingCustomer(subject, "polar");
		await registry.requestAccountDeletion(subject);
		await eraseAccount(subject);

		expect(isFailure(await syncCustomer(customer?.provider_customer_id ?? "", "webhook"))).toBe(
			true,
		);
		expect(await mentions(subject)).toEqual([]);
		expect(await tablesOf(subject)).toBe(0);
	});

	test("never runs for somebody whose deletion nobody asked for", async () => {
		let { subject } = await reader(`https://${generateUUID()}.example.com/feed.xml`);

		await eraseAccount(subject);

		expect(await userStore(subject).hasReader()).toBe(true);
		expect((await mentions(subject)).length).toBe(4);
	});

	test("of somebody who never used the app stores nothing for them", async () => {
		let subject = person();
		await registry.requestAccountDeletion(subject);

		await eraseAccount(subject);

		expect(await tablesOf(subject)).toBe(0);
	});
});
