/**
 * Addresses accounts moved away from, each kept while its owner can still bring it back. Until
 * then nobody else gets an account with it, so undoing a change always has an address to return.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, gte, ilike, lte } from "remix/data-table";

import type { SelectEmailChange } from "~/database/schema";

import { emailChanges } from "~/database/schema";

/** How long the owner of an earlier address has to bring it back. */
export const EMAIL_UNDO_WINDOW = toMs("7 days");

export const EmailChanges = createModel(emailChanges, {
	generateId: generateUUID,

	methods: {
		/** The earlier addresses of one account that are still kept, newest first. */
		async findBySubjectId(subjectId: string): Promise<SelectEmailChange[]> {
			return await this.query()
				.where({ subject_id: subjectId })
				.orderBy("changed_at", "desc")
				.all();
		},

		/**
		 * The change that moved an account away from an address and can still be undone, matched in
		 * any letter case, or `null`. An exact comparison decides, as `_` is a wildcard to `ilike`.
		 */
		async findHolding(address: string, now: number): Promise<SelectEmailChange | null> {
			let wanted = address.toLowerCase();
			let rows = await this.query()
				.where(ilike("previous_address", wanted))
				.where(gt("undo_until", now))
				.orderBy("changed_at", "asc")
				.all();
			return rows.find((row) => row.previous_address.toLowerCase() === wanted) ?? null;
		},

		/**
		 * Keeps the address an account is about to leave.
		 *
		 * @param provedAt - When whoever is changing it had signed in.
		 */
		record(subjectId: string, previousAddress: string, provedAt: number, now: number) {
			return this.create({
				subject_id: subjectId,
				previous_address: previousAddress,
				proved_at: provedAt,
				changed_at: now,
				undo_until: now + EMAIL_UNDO_WINDOW,
			});
		},

		/** Forgets a change and every later one of its account, once its address is back. */
		async forgetFrom(change: SelectEmailChange): Promise<void> {
			await this.query()
				.where({ subject_id: change.subject_id })
				.where(gte("changed_at", change.changed_at))
				.delete();
		},

		/** Deletes the changes nobody can undo anymore, answering how many. */
		async deleteOver(now: number): Promise<number> {
			return (await this.query().where(lte("undo_until", now)).delete()).affectedRows;
		},
	},
});

/** An address an account moved away from, as reads return it. */
export type EmailChange = ModelRow<typeof EmailChanges>;

export default EmailChanges;
