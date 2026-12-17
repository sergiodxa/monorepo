/**
 * Telling apps that an account was deleted. Each app that listens gets a signed event, sent until
 * it answers that it has it, so a deploy or an outage there loses nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { AuthModels } from "~/app/models";
import type { SelectClient } from "~/database/schema";

import jobs from "~/app/jobs";
import { redirectUrisOf } from "~/app/models/clients";
import { sign } from "~/app/services/signing-keys";
import SecurityEventToken, {
	SECURITY_EVENT_TYPE,
} from "~/app/services/tokens/security-event-token";

/** How long an app has to answer before the delivery counts as failed. */
const DELIVERY_TIMEOUT_MS = 10_000;

/** Where an app listens when its client names no address, on the app's own host. */
export const SECURITY_EVENTS_PATH = "/.well-known/security-events";

/** How long the page that deletes an account waits to learn whether an app listens. */
const LISTENING_TIMEOUT_MS = 2000;

/** The answers of an app that has nothing at the default address. */
const NOBODY_THERE: readonly number[] = [404, 405, 410];

type AppAddresses = Pick<SelectClient, "security_events_uri"> &
	Parameters<typeof redirectUrisOf>[0];

/**
 * Where an app is told that an account was deleted: the address its client names, or else the
 * default one on the host it signs people in at. `null` for an app that only runs locally.
 */
export function securityEventsAddress(client: AppAddresses): string | null {
	if (client.security_events_uri) return client.security_events_uri;
	let home = redirectUrisOf(client).find((uri) => URL.parse(uri)?.protocol === "https:");
	return home ? new URL(SECURITY_EVENTS_PATH, home).href : null;
}

/**
 * Whether an app will hear that an account was deleted. At the default address it is sent an
 * empty token, which a receiver has to answer with `400` (RFC 8935).
 */
export async function hearsSecurityEvents(client: AppAddresses): Promise<boolean> {
	if (client.security_events_uri) return true;
	let address = securityEventsAddress(client);
	if (!address) return false;
	let answered = await wrap(() => post(address, "", LISTENING_TIMEOUT_MS));
	return !isFailure(answered) && answered.data.status === 400;
}

/** Posts a token as RFC 8935 says. A redirect is handed back, since following it drops the body. */
async function post(address: string, token: string, timeout: number): Promise<Response> {
	return await fetch(address, {
		method: "POST",
		headers: { "Content-Type": SECURITY_EVENT_TYPE, Accept: "application/json" },
		body: token,
		redirect: "manual",
		signal: AbortSignal.timeout(timeout),
	});
}

/** What became of a notice: the app has it, or there is nobody to tell. */
export type Delivery = "delivered" | "dropped";

/** Queues a delivery for each notice. One that cannot be queued waits for the daily run. */
export async function queueSecurityEvents(
	ctx: { log: Log },
	eventIds: readonly string[],
): Promise<void> {
	for (let eventId of eventIds) {
		let queued = await wrap(async () => {
			let { dispatcher } = await import("~/app/initializers/dispatcher");
			await dispatcher.enqueue(jobs.securityEvents.deliver, { eventId });
		});
		if (isFailure(queued)) {
			ctx.log.warn("security_event.not_queued", {
				event_id: eventId,
				error: queued.error.message,
			});
		}
	}
}

/**
 * Sends one notice and forgets it once its app answers with any `2xx`, or has nothing at the
 * default address. A notice about an account
 * that still exists is left alone: its deletion stopped halfway and will run again.
 *
 * @returns What became of it, or why it has to be sent again.
 */
export async function deliverSecurityEvent(
	models: AuthModels,
	eventId: string,
): Promise<Result<Delivery, Error>> {
	let notice = await models.securityEvents.find(eventId);
	if (!notice) return success("dropped");
	if (await models.subjects.find(notice.subject_id)) {
		return failure(new Error("The account still exists"));
	}

	let client = await models.clients.find(notice.client_id);
	let address = client && securityEventsAddress(client);
	if (!address) {
		await models.securityEvents.delete(eventId);
		return success("dropped");
	}

	let sent = await wrap(async () => {
		let token = await sign(SecurityEventToken.accountPurged(notice));
		let response = await post(address, token, DELIVERY_TIMEOUT_MS);
		if (response.ok) return "delivered" as const;
		let unheard = !client?.security_events_uri && NOBODY_THERE.includes(response.status);
		if (unheard) return "dropped" as const;
		throw new Error(`The app answered ${response.status}`);
	});

	if (isFailure(sent)) {
		await models.securityEvents.recordAttempt(notice);
		return sent;
	}
	await models.securityEvents.delete(eventId);
	return success(sent.data);
}
