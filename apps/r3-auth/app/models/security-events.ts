/**
 * The notices that an account was deleted which an app has not confirmed yet, one per app and
 * person. A row outlives the account it is about and goes once its app has it, so nothing of the
 * person stays here longer than telling everyone takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { lte } from "remix/data-table";

import { securityEvents } from "~/database/schema";

/** How long an app that does not answer is tried for, once a day. */
export const SECURITY_EVENT_TTL = toMs("30 days");

export const SecurityEvents = createModel(securityEvents, {
	generateId: generateUUID,
	optional: ["attempts"],

	methods: {
		/**
		 * Records a notice for each app, keeping one already waiting.
		 *
		 * @returns The ids of every notice waiting about this person.
		 */
		async recordFor(subjectId: string, clientIds: readonly string[]): Promise<string[]> {
			let waiting = await this.query().where({ subject_id: subjectId }).all();
			let known = new Set(waiting.map((row) => row.client_id));
			let ids = waiting.map((row) => row.id);
			for (let clientId of clientIds) {
				if (known.has(clientId)) continue;
				ids.push(unwrap(await this.create({ client_id: clientId, subject_id: subjectId })).id);
			}
			return ids;
		},

		/** Counts a delivery the app did not accept. */
		async recordAttempt(row: { id: string; attempts: number }): Promise<void> {
			await this.query()
				.where({ id: row.id })
				.update({ attempts: row.attempts + 1 });
		},

		/** Gives up on the notices no app took in time, answering them so they can be logged. */
		async takeOver(now: number) {
			let over = await this.query()
				.where(lte("created_at", now - SECURITY_EVENT_TTL))
				.all();
			for (let row of over) await this.delete(row.id);
			return over;
		},
	},
});

/** A notice an app has yet to confirm, as reads return it. */
export type SecurityEvent = ModelRow<typeof SecurityEvents>;

export default SecurityEvents;
