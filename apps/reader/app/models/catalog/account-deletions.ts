/**
 * The accounts whose data the app owes an erasure, one row per deleted person. A row is written
 * before the identity provider is answered and leaves only once everything is gone, so a failed
 * attempt is always found again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SelectAccountDeletion } from "~/database/catalog-schema";

import { createModel } from "~/app/models/catalog/context";
import { accountDeletions } from "~/database/catalog-schema";

/** The deletions still owed or just finished, keyed by the deleted person. */
export const AccountDeletions = createModel(accountDeletions, {
	methods: {
		/** Every deletion on record, oldest first. */
		async pending(): Promise<SelectAccountDeletion[]> {
			return await this.query().orderBy("requested_at", "asc").all();
		},

		/** Records when everything was first gone, for the sweep that erases once more later. */
		async markErased(subject: string, at: number): Promise<void> {
			await this.query().where({ subject }).update({ erased_at: at });
		},

		/** Forgets the person altogether, once nothing about them is left to find. */
		async settle(subject: string): Promise<void> {
			await this.query().where({ subject }).delete();
		},
	},
});

export default AccountDeletions;
