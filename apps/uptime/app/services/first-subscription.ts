/**
 * The one-time celebration of an owner's first monitoring subscription. Opening the checkout
 * leaves a note in the session, and the dashboard the checkout returns to trades that note for
 * the celebration once the database confirms the subscription.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Session } from "remix/session";

import * as s from "remix/data-schema";

import type { UptimeModels } from "~/app/models";

import { isEntitlingStatus } from "~/app/models/subscriptions";

/** The query parameter a completed checkout returns with. */
const CHECKOUT_PARAM = "checkout";

/** The value {@link CHECKOUT_PARAM} carries. */
const CHECKOUT_DONE = "done";

/** The session key of the note, which stays until it is celebrated or found stale. */
const FIRST_CHECKOUT_KEY = "firstCheckout";

/** How long a checkout may take to come back: long enough to fetch a card or ask for approval. */
const FIRST_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000;

/** The note, naming its owner because one browser session can sign in as somebody else. */
const FirstCheckoutSchema = s.object({ ownerId: s.string(), openedAt: s.number() });

/**
 * What a return from checkout amounts to: `confirmed` is celebrated now, `waiting` still needs
 * the platform's webhook, and `none` is every other visit.
 */
export type FirstSubscription = "none" | "waiting" | "confirmed";

/** Marks an address as the one a completed checkout returns to. A hint only: anyone can type it. */
export function markCheckoutReturn(url: URL): URL {
	let marked = new URL(url);
	marked.searchParams.set(CHECKOUT_PARAM, CHECKOUT_DONE);
	return marked;
}

/** Whether the address says it comes from a completed checkout. */
export function isCheckoutReturn(url: URL): boolean {
	return url.searchParams.get(CHECKOUT_PARAM) === CHECKOUT_DONE;
}

/** The path and query of the same page without the mark, safe to refresh, bookmark or share. */
export function withoutCheckoutReturn(url: URL): string {
	let plain = new URL(url);
	plain.searchParams.delete(CHECKOUT_PARAM);
	return plain.pathname + plain.search;
}

/**
 * Notes that the owner went to a checkout holding no subscription, past or present. An owner
 * with any recorded one leaves no note, so subscribing again stays quiet.
 */
export async function noteFirstCheckout(
	session: Session | undefined,
	models: UptimeModels,
	ownerId: string,
): Promise<void> {
	let recorded = await models.subscriptions.query().where({ external_customer_id: ownerId }).all();
	if (recorded.length > 0) session?.unset(FIRST_CHECKOUT_KEY);
	else session?.set(FIRST_CHECKOUT_KEY, { ownerId, openedAt: Date.now() });
}

/**
 * Decides what the owner's return from checkout amounts to. Answering `confirmed` spends the
 * note with this request, so a refresh or the same address opened again reads `none`.
 */
export async function takeFirstSubscription(
	session: Session | undefined,
	models: UptimeModels,
	ownerId: string,
): Promise<FirstSubscription> {
	let note = s.parseSafe(FirstCheckoutSchema, session?.get(FIRST_CHECKOUT_KEY));
	if (!note.success || note.value.ownerId !== ownerId) return "none";
	if (Date.now() - note.value.openedAt > FIRST_CHECKOUT_TTL_MS) return "none";

	let recorded = await models.subscriptions.query().where({ external_customer_id: ownerId }).all();
	let [first] = recorded;
	if (recorded.length > 1 || first?.status === "revoked") return "none";
	if (first === undefined || !isEntitlingStatus(first.status)) return "waiting";

	session?.unset(FIRST_CHECKOUT_KEY);
	return "confirmed";
}
