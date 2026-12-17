/**
 * Telling apps that an account was deleted. Each app that has an address for it gets a signed
 * event, sent until it answers that it has it, so a deploy or an outage there loses nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { AuthModels } from "~/app/models";

import jobs from "~/app/jobs";
import { sign } from "~/app/services/signing-keys";
import SecurityEventToken, {
	SECURITY_EVENT_TYPE,
} from "~/app/services/tokens/security-event-token";

/** How long an app has to answer before the delivery counts as failed. */
const DELIVERY_TIMEOUT_MS = 10_000;

/** What became of a notice: the app has it, or there is nobody to tell anymore. */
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
 * Sends one notice and forgets it once its app answers with any `2xx`. A notice about an account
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
	let address = client?.security_events_uri;
	if (!address) {
		await models.securityEvents.delete(eventId);
		return success("dropped");
	}

	let sent = await wrap(async () => {
		let response = await fetch(address, {
			method: "POST",
			headers: { "Content-Type": SECURITY_EVENT_TYPE, Accept: "application/json" },
			body: await sign(SecurityEventToken.accountPurged(notice)),
			signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
		});
		if (!response.ok) throw new Error(`The app answered ${response.status}`);
	});

	if (isFailure(sent)) {
		await models.securityEvents.recordAttempt(notice);
		return sent;
	}
	await models.securityEvents.delete(eventId);
	return success("delivered");
}
