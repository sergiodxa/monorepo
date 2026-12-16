/**
 * Two-step resets waiting out their delay. A subject has at most one, and asking again while
 * it waits keeps the first date, so neither the owner nor anyone else can move it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, lte } from "remix/data-table";

import type { SelectSubject, SelectTwoStepReset } from "~/database/schema";

import { resetSubject, twoStepResets } from "~/database/schema";

/** How long a reset proved by email alone waits, the time its owner has to stop it. */
export const TWO_STEP_RESET_WAIT = toMs("3 days");

/** How long a reset can be finished for once it opens. */
const RESET_WINDOW = toMs("7 days");

/** A waiting reset with the person it belongs to. */
export interface ResetWithSubject extends SelectTwoStepReset {
	subject: SelectSubject | null;
}

export const TwoStepResets = createModel(twoStepResets, {
	generateId: generateUUID,

	methods: {
		/** The reset a subject is waiting on or can finish, or `null` when there is none. */
		async findCurrent(subjectId: string, now: number): Promise<SelectTwoStepReset | null> {
			let row = await this.findBy({ subject_id: subjectId });
			return row && row.closes_at > now ? row : null;
		},

		/**
		 * Starts the wait, or answers the one already running.
		 *
		 * @returns The reset, and whether this call started it.
		 */
		async request(subjectId: string, now: number) {
			let existing = await this.findBy({ subject_id: subjectId });
			if (existing && existing.closes_at > now) return { reset: existing, started: false };
			if (existing) await this.query().where({ id: existing.id }).delete();

			let opensAt = now + TWO_STEP_RESET_WAIT;
			let reset = unwrap(
				await this.create({
					subject_id: subjectId,
					opens_at: opensAt,
					closes_at: opensAt + RESET_WINDOW,
				}),
			);
			return { reset, started: true };
		},

		/** Every reset still waiting, with its subject, for the daily reminder. */
		waiting(now: number): Promise<ResetWithSubject[]> {
			return this.query()
				.where(gt("opens_at", now))
				.orderBy("opens_at", "asc")
				.with({ subject: resetSubject })
				.all();
		},

		/** Stops a reset, answering whether there was one to stop. */
		async cancel(id: string): Promise<boolean> {
			return (await this.query().where({ id }).delete()).affectedRows === 1;
		},

		/** Forgets a subject's reset, once it is finished or its authenticator turned up. */
		async removeBySubject(subjectId: string): Promise<number> {
			return (await this.query().where({ subject_id: subjectId }).delete()).affectedRows;
		},

		/** Deletes the resets nobody finished in time, answering how many. */
		async deleteClosed(now: number): Promise<number> {
			return (await this.query().where(lte("closes_at", now)).delete()).affectedRows;
		},
	},
});

/** A two-step reset, as reads return it. */
export type TwoStepReset = ModelRow<typeof TwoStepResets>;

export default TwoStepResets;
