/**
 * The queue of accounts waiting to be erased. A row means "still owed" and its absence means
 * "nothing to do". A row comes from the person asking here, who may still cancel, or from the
 * identity provider saying their account is already gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { getTableName, isNull } from "remix/data-table";

import type { SelectAccountDeletion } from "~/database/schema";

import { accountDeletions } from "~/database/schema";

/** Every column, so the upsert's `RETURNING` hands back a whole row. */
const COLUMNS = ["id", "created_at", "subject_id", "email", "requested_at", "purged_at"] as const;

export const AccountDeletions = createModel(accountDeletions, {
	generateId: generateUUID,

	methods: {
		/**
		 * Records a subject's deletion request, or returns the one they already have. One upsert
		 * keyed on `subject_id` keeps a double-submitted form to a single row; a repeat takes the
		 * fresher `email` the confirmation mail needs and keeps the original `requested_at`.
		 *
		 * @throws When the upsert yields no row; every path through it writes one.
		 */
		async enqueue(
			subjectId: string,
			email: string,
			requestedAt: number = Date.now(),
		): Promise<SelectAccountDeletion> {
			let result = await this.db.exec(
				`INSERT INTO ${getTableName(accountDeletions)} (id, created_at, subject_id, email, requested_at)
				 VALUES (?, ?, ?, ?, ?)
				 ON CONFLICT (subject_id) DO UPDATE SET email = excluded.email
				RETURNING ${COLUMNS.join(", ")}`,
				[generateUUID(), requestedAt, subjectId, email, requestedAt],
			);

			let [row] = (result.rows ?? []) as unknown as SelectAccountDeletion[];
			if (!row) throw new Error(`Failed to enqueue account deletion for ${subjectId}`);
			return row;
		},

		/**
		 * Records that the identity provider deleted a subject's account. A request the person
		 * already made here keeps its row and its address, and can no longer be cancelled; a
		 * notice delivered twice leaves the first one's time.
		 */
		async enqueuePurged(subjectId: string, purgedAt: number = Date.now()): Promise<void> {
			await this.db.exec(
				`INSERT INTO ${getTableName(accountDeletions)} (id, created_at, subject_id, requested_at, purged_at)
				 VALUES (?, ?, ?, ?, ?)
				 ON CONFLICT (subject_id) DO UPDATE SET purged_at = COALESCE(purged_at, excluded.purged_at)`,
				[generateUUID(), purgedAt, subjectId, purgedAt, purgedAt],
			);
		},

		/**
		 * The whole queue, oldest request first, for the daily sweep to work through. Unbounded
		 * on purpose: the table is near-empty on almost every run, and a deletion promise must
		 * reach whoever asked, however long the queue grows.
		 */
		listPending() {
			return this.query().orderBy("requested_at", "asc").all();
		},

		/**
		 * Cancels the request a person made here, if any. An account already deleted at the
		 * identity provider stays queued.
		 */
		async cancel(subjectId: string): Promise<void> {
			await this.query().where({ subject_id: subjectId }).where(isNull("purged_at")).delete();
		},

		/** Removes a subject's queued request once their erasure is finished. */
		async remove(subjectId: string): Promise<void> {
			await this.query().where({ subject_id: subjectId }).delete();
		},
	},
});

/** A queued account deletion, as reads return it. */
export type AccountDeletion = ModelRow<typeof AccountDeletions>;

export default AccountDeletions;
