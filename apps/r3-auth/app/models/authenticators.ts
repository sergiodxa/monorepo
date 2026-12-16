/**
 * The authenticator app each subject confirmed: its encrypted secret, the newest step a code
 * was accepted for, and the count of wrong codes that locks it. Every write is conditional on
 * the row as read, so simultaneous guesses are counted one by one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";

import type { SelectAuthenticator } from "~/database/schema";

import { authenticators } from "~/database/schema";

/** Wrong codes in a row that lock the authenticator; every further batch of them locks it again. */
export const AUTHENTICATOR_ATTEMPTS = 5;

/** How long the first lock lasts. Each one after it lasts twice as long, up to {@link LONGEST_LOCK}. */
const FIRST_LOCK = toMs("15 minutes");
const LONGEST_LOCK = toMs("1 day");

/** When a run of wrong codes this long unlocks, or `null` while it is still under the limit. */
function lockAfter(attempts: number, now: number): number | null {
	if (attempts % AUTHENTICATOR_ATTEMPTS !== 0) return null;
	let locks = attempts / AUTHENTICATOR_ATTEMPTS;
	return now + Math.min(LONGEST_LOCK, FIRST_LOCK * 2 ** (locks - 1));
}

export const Authenticators = createModel(authenticators, {
	generateId: generateUUID,
	optional: ["failed_attempts"],

	methods: {
		/** A subject's confirmed authenticator, or `null` while two-step sign-in is off. */
		findBySubject(subjectId: string) {
			return this.findBy({ subject_id: subjectId });
		},

		/**
		 * Stores a confirmed authenticator, replacing the subject's earlier one.
		 *
		 * @param step - The step of the code that confirmed it, which is thereby already used.
		 */
		async enrol(subjectId: string, sealedSecret: string, step: number, now: number): Promise<void> {
			let values = {
				sealed_secret: sealedSecret,
				last_used_step: step,
				last_used_at: now,
				failed_attempts: 0,
				locked_until: null,
			};
			let existing = await this.findBy({ subject_id: subjectId });
			if (existing) unwrap(await this.update(existing.id, values));
			else unwrap(await this.create({ ...values, subject_id: subjectId }));
		},

		/**
		 * Counts a guess before its code is checked, so a burst of parallel guesses is never
		 * larger than the allowance. {@link recordUse} clears the count for a right one.
		 *
		 * @returns Whether the guess may be checked; `false` means another one was first.
		 */
		async reserveAttempt(row: SelectAuthenticator, now: number): Promise<boolean> {
			let attempts = row.failed_attempts + 1;
			let result = await this.query()
				.where({ id: row.id, failed_attempts: row.failed_attempts })
				.update({ failed_attempts: attempts, locked_until: lockAfter(attempts, now) });
			return result.affectedRows === 1;
		},

		/**
		 * Records an accepted code's step, which makes that code and every older one used.
		 *
		 * @returns Whether this call recorded it; `false` means the code was just used elsewhere.
		 */
		async recordUse(row: SelectAuthenticator, step: number, now: number): Promise<boolean> {
			let result = await this.query()
				.where({ id: row.id, last_used_step: row.last_used_step })
				.update({
					last_used_step: step,
					last_used_at: now,
					failed_attempts: 0,
					locked_until: null,
				});
			return result.affectedRows === 1;
		},

		/** Forgets a subject's authenticator, which turns two-step sign-in off. */
		async removeBySubject(subjectId: string): Promise<void> {
			await this.query().where({ subject_id: subjectId }).delete();
		},
	},
});

/** A confirmed authenticator, as reads return it. */
export type Authenticator = ModelRow<typeof Authenticators>;

export default Authenticators;
