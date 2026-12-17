/**
 * The shared database, and the only module that holds its binding: the feed catalog, which
 * names a feed by the id it assigns the first time anybody follows it, the billing projection
 * of what the payment platform last said, the support visits under way, and deleted accounts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WebhookDelivery, WebhookStore } from "@sdxc/billing";

import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { TypeID } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v7";
import { env } from "cloudflare:workers";
import { Database, sql } from "remix/data-table";

import type { CatalogModels } from "~/app/models/catalog";
import type { NewVisit } from "~/app/services/support/visit";
import type {
	SelectAccountDeletion,
	SelectBillingCustomer,
	SelectBillingSubscription,
	SelectSupportVisit,
} from "~/database/catalog-schema";

import { catalogModels } from "~/app/models/catalog";

/** The isolate's connection, opened by whichever follow or poll reaches it first. */
let database: Database | undefined;

/** The catalog's models, bound once per isolate to {@link connect}'s connection. */
let models: CatalogModels | undefined;

/**
 * Opens the catalog's connection, once per isolate. `now` is overridden to epoch-ms
 * because the timestamp columns hold milliseconds since the epoch: D1 binds an integer,
 * which sorts and compares correctly against every row already stored.
 */
function connect(): Database {
	return (database ??= new Database(createD1DatabaseAdapter(env.PLATFORM_DB), {
		now: () => Date.now(),
	}));
}

/**
 * The catalog's models over the isolate's connection. Each write commits on its own, since
 * D1 runs no interactive transaction, so every one of them is a single statement.
 */
function catalog(): CatalogModels {
	return (models ??= catalogModels.bind({ db: connect() }));
}

/**
 * Runs a query that reads no table through the connection every catalog call uses, so a
 * health probe proves the binding and the adapter answer without reading a row.
 */
export async function pingCatalog(): Promise<void> {
	await connect().exec("SELECT 1");
}

/**
 * Exchanges a canonical feed URL for the id that names its Durable Object, minting one
 * for a URL nobody has followed yet and returning the existing id for one somebody has.
 *
 * @param feedUrl - The canonical URL, as discovery finally reported it
 * @param title - The feed's title, denormalized so a list reads without waking the object
 * @returns The feed's id, which `env.FEED.getByName` addresses its object by
 * @example
 * let feedId = await registerFeed(discovered.url, discovered.title);
 * await env.FEED.getByName(feedId).subscribe(subject);
 */
export async function registerFeed(feedUrl: string, title: string): Promise<string> {
	let minted = TypeID.fromUUID("feed", generateUUID()).toString();

	let { rows = [] } = await connect().exec(sql`
		insert into feeds (id, feed_url, title, created_at)
		values (${minted}, ${feedUrl}, ${title}, ${Date.now()})
		on conflict (feed_url) do update set feed_url = excluded.feed_url
		returning id
	`);

	let id = rows[0]?.["id"];
	if (typeof id !== "string") throw new Error(`the catalog returned no id for ${feedUrl}`);

	return id;
}

/**
 * Records that a feed published something, which is the only thing that moves the stamp:
 * call it where a poll stores an item, so a `304` and an idle feed both leave it alone
 * and the column means what a list of feeds would suggest it means.
 *
 * @param feedId - The feed whose stamp moves
 * @returns Whether the stamp landed, so a caller that logs its poll can say it did not
 */
export async function stampActivity(feedId: string): Promise<boolean> {
	try {
		return await catalog().feeds.stamp(feedId, Date.now());
	} catch {
		return false;
	}
}

/**
 * Writes what a feed calls itself, once its own object has read the document and knows.
 * The id is minted from a URL, before anything has been fetched, so the row starts out
 * named after the address it was created from.
 *
 * @param feedId - The feed being named
 * @param title - The title the feed document carries
 * @returns Whether the name landed
 */
export async function renameFeed(feedId: string, title: string): Promise<boolean> {
	try {
		return await catalog().feeds.rename(feedId, title);
	} catch {
		return false;
	}
}

/**
 * Marks a feed as having lost its last subscriber, which starts its grace period. The row
 * stays. A feed serving out its week is visible as exactly that, and a reader who follows
 * it again inside the week is handed the same id and the same object, with its items st
 *
 * @param feedId - The feed whose last subscriber just left
 */
export async function retireFeed(feedId: string): Promise<void> {
	try {
		await catalog().feeds.retire(feedId, Date.now());
	} catch {}
}

/**
 * Returns a retired feed to service, for a subscriber arriving inside its grace period.
 * Safe on a feed that was never retired: it clears a column that is already clear.
 *
 * @param feedId - The feed somebody has just followed again
 */
export async function reviveFeed(feedId: string): Promise<void> {
	try {
		await catalog().feeds.revive(feedId);
	} catch {}
}

/**
 * Drops a feed from the catalog, which the purge does alongside clearing the object's
 * storage and its head key. Call it only from that purge.
 *
 * @param feedId - The feed being purged
 * @returns Whether a row was there to delete
 */
export async function deleteFeed(feedId: string): Promise<boolean> {
	return await catalog().feeds.purge(feedId);
}

/**
 * Reads the customer identity a reader is billed through, or `null` while they are a
 * customer of nothing — which is every reader who has never opened a checkout.
 *
 * @param subject - The reader's OIDC subject
 * @param connection - The credential set that issued the id
 */
export async function findBillingCustomer(
	subject: string,
	connection: string,
): Promise<SelectBillingCustomer | null> {
	return await catalog().billingCustomers.forSubject(subject, connection);
}

/**
 * Reads the reader behind a customer id the platform reported, which is the fallback for a
 * customer record created without this app's own subject on it.
 *
 * @param connection - The credential set that issued the id
 * @param providerCustomerId - The customer id as the platform reports it
 */
export async function findBillingCustomerByProviderId(
	connection: string,
	providerCustomerId: string,
): Promise<SelectBillingCustomer | null> {
	return await catalog().billingCustomers.forProviderId(connection, providerCustomerId);
}

/**
 * Records that a reader is a customer of one connection, which is what puts them in the
 * daily sweep's bounded walk.
 *
 * @param subject - The reader's OIDC subject
 * @param connection - The credential set that issued the id
 * @param providerCustomerId - The customer id as the platform reports it
 */
export async function linkBillingCustomer(
	subject: string,
	connection: string,
	providerCustomerId: string,
): Promise<void> {
	let now = Date.now();

	await connect().exec(sql`
		insert into billing_customers
			(subject, connection, provider_customer_id, created_at, updated_at)
		values (${subject}, ${connection}, ${providerCustomerId}, ${now}, ${now})
		on conflict (subject, connection) do update set
			provider_customer_id = excluded.provider_customer_id,
			updated_at = excluded.updated_at
	`);
}

/**
 * The last snapshot written for a reader, or `null` before the first one.
 *
 * @param subject - The reader's OIDC subject
 */
export async function readSubscription(subject: string): Promise<SelectBillingSubscription | null> {
	return await catalog().billingSubscriptions.forSubject(subject);
}

/** What one snapshot writes into the projection, as the platform reported it. */
export interface SubscriptionSnapshot {
	subject: string;
	connection: string;
	subscriptionId: string | null;
	status: string;
	productSlug: string | null;
	currentPeriodEnd: number | null;
	cancelAtPeriodEnd: boolean;
	/** Epoch milliseconds the platform answered at. */
	checkedAt: number;
	providerData: string | null;
}

/**
 * Writes what the platform last said about a reader's subscription.
 *
 * A snapshot carrying an older read than the stored row leaves it alone, so two reads
 * taken seconds apart converge on the later one whichever write arrives second.
 *
 * @param snapshot - The platform's answer, as one row of the projection
 * @returns Whether this snapshot is the one now stored
 */
export async function writeSubscription(snapshot: SubscriptionSnapshot): Promise<boolean> {
	let now = Date.now();

	let { rows = [] } = await connect().exec(sql`
		insert into subscriptions (
			subject, billing_connection, billing_subscription_id, status, product_slug,
			current_period_end, cancel_at_period_end, checked_at, provider_data,
			created_at, updated_at
		)
		values (
			${snapshot.subject}, ${snapshot.connection}, ${snapshot.subscriptionId},
			${snapshot.status}, ${snapshot.productSlug}, ${snapshot.currentPeriodEnd},
			${snapshot.cancelAtPeriodEnd ? 1 : 0}, ${snapshot.checkedAt}, ${snapshot.providerData},
			${now}, ${now}
		)
		on conflict (subject) do update set
			billing_connection = excluded.billing_connection,
			billing_subscription_id = excluded.billing_subscription_id,
			status = excluded.status,
			product_slug = excluded.product_slug,
			current_period_end = excluded.current_period_end,
			cancel_at_period_end = excluded.cancel_at_period_end,
			checked_at = excluded.checked_at,
			provider_data = excluded.provider_data,
			updated_at = excluded.updated_at
		where excluded.checked_at >= subscriptions.checked_at
		returning subject
	`);

	return rows.length > 0;
}

/**
 * One page of the readers who have ever reached a checkout, which is the whole of what
 * the daily reconciliation walks.
 *
 * @param connection - The credential set to walk
 * @param limit - How many rows the page holds
 * @param after - The subject the previous page ended on, or `null` for the first page
 */
export async function pageBillingCustomers(
	connection: string,
	limit: number,
	after: string | null = null,
): Promise<SelectBillingCustomer[]> {
	return await catalog().billingCustomers.page(connection, limit, after);
}

/** One delivery row as D1 holds it, where the two verdicts are integers rather than booleans. */
interface DeliveryRow {
	valid: number | boolean;
	processed: number | boolean;
}

/** Reads one of D1's integer verdicts as the boolean the store's shape carries. */
function verdict(value: DeliveryRow["valid"]): boolean {
	return value === true || value === 1;
}

/**
 * Where billing deliveries are kept, so a replay is recognized against a durable key and
 * the exact bytes a signature covered stay readable after a handler got something wrong.
 *
 * @example new BillingWebhook(polar, handlers, { store: deliveries });
 */
export let deliveries: WebhookStore = {
	/**
	 * Reads a recorded delivery.
	 *
	 * @param id - The platform's delivery id
	 * @returns The row, or `null` when this delivery has never arrived
	 */
	async find(id: string): Promise<WebhookDelivery | null> {
		let row = await catalog().billingDeliveries.find(id);
		if (row === null) return null;

		return {
			id: row.id,
			type: row.type,
			payload: row.payload,
			valid: verdict(row.valid),
			processed: verdict(row.processed),
		};
	},

	/**
	 * Writes a delivery, replacing any row sharing its id, so a redelivery of an unfinished
	 * one is measured against the bytes that arrived last.
	 *
	 * @param delivery - The delivery and the signature verdict on it
	 */
	async record(delivery: WebhookDelivery): Promise<void> {
		await connect().exec(sql`
			insert into billing_webhook_deliveries
				(id, type, payload, valid, processed, received_at)
			values (
				${delivery.id}, ${delivery.type}, ${delivery.payload},
				${delivery.valid ? 1 : 0}, ${delivery.processed ? 1 : 0}, ${Date.now()}
			)
			on conflict (id) do update set
				type = excluded.type,
				payload = excluded.payload,
				valid = excluded.valid,
				processed = excluded.processed
		`);
	},

	/**
	 * Marks a delivery handled, which is what a later replay is measured against.
	 *
	 * @param id - The platform's delivery id
	 */
	async markProcessed(id: string): Promise<void> {
		await catalog().billingDeliveries.markProcessed(id);
	},
};

/**
 * Records a support visit the moment its sign-in finishes, which is what lets the visitor in.
 *
 * @param visit - The visit, as its ID token describes it
 */
export async function openSupportVisit(visit: NewVisit): Promise<void> {
	await catalog().supportVisits.open(visit);
}

/**
 * Reads a support visit while it lasts, and `null` from the moment it ends. A database that
 * does not answer throws, so a visitor is let in only by a row that was really read.
 *
 * @param id - The visit's `sid` at the identity provider
 */
export async function findOpenSupportVisit(id: string): Promise<SelectSupportVisit | null> {
	return await catalog().supportVisits.findOpen(id);
}

/**
 * Ends a support visit at once. Ending one that is already over changes nothing.
 *
 * @param id - The visit's `sid` at the identity provider
 */
export async function endSupportVisit(id: string): Promise<void> {
	await catalog().supportVisits.end(id);
}

/**
 * Ends every support visit a person is part of, as the one visited or as the visitor.
 *
 * @param subject - The person, as the identity provider names them
 */
export async function forgetSupportVisits(subject: string): Promise<void> {
	await catalog().supportVisits.forget(subject);
}

/**
 * Records that a person's account is gone and their data must follow. Asking again leaves the
 * first request as it was.
 *
 * @param subject - The deleted person, as the identity provider names them
 */
export async function requestAccountDeletion(subject: string): Promise<void> {
	await connect().exec(sql`
		insert into account_deletions (subject, requested_at)
		values (${subject}, ${Date.now()})
		on conflict (subject) do nothing
	`);
}

/**
 * The deletion on record for a person, or `null` when nobody asked for one or it is settled.
 *
 * @param subject - The deleted person
 */
export async function findAccountDeletion(subject: string): Promise<SelectAccountDeletion | null> {
	return await catalog().accountDeletions.find(subject);
}

/** Every deletion on record, oldest first, which is what the daily sweep goes through. */
export async function pendingAccountDeletions(): Promise<SelectAccountDeletion[]> {
	return await catalog().accountDeletions.pending();
}

/**
 * Records that everything about a person was erased, ahead of the sweep that looks once more.
 *
 * @param subject - The deleted person
 * @param at - Epoch milliseconds the erasure finished
 */
export async function markAccountErased(subject: string, at: number): Promise<void> {
	await catalog().accountDeletions.markErased(subject, at);
}

/**
 * Deletes the record of a deletion, the last thing the database knows about the person.
 *
 * @param subject - The deleted person
 */
export async function settleAccountDeletion(subject: string): Promise<void> {
	await catalog().accountDeletions.settle(subject);
}

/**
 * Deletes what the billing projection holds about a person: their subscription, every delivery
 * that names them or their customer, and the customer itself last, which is what names it.
 *
 * @param subject - The deleted person
 */
export async function forgetBilling(subject: string): Promise<void> {
	await connect().exec(sql`delete from subscriptions where subject = ${subject}`);
	await connect().exec(sql`
		delete from billing_webhook_deliveries
		where instr(payload, ${subject}) > 0 or exists (
			select 1 from billing_customers
			where subject = ${subject} and instr(payload, provider_customer_id) > 0
		)
	`);
	await connect().exec(sql`delete from billing_customers where subject = ${subject}`);
}
