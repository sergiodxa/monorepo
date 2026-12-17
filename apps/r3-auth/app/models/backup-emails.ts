/**
 * The address an account can be recovered with, one per account and no account's twice. It also
 * holds the recovery under way, so removing the address ends what was asked with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt } from "remix/data-table";

import type { SelectBackupEmail, SelectSubject } from "~/database/schema";

import { backupEmails, backupSubject } from "~/database/schema";

/** How long a recovery waits, the time the account's owner has to stop it. */
export const RECOVERY_WAIT = toMs("3 days");

/** How long a recovery can be finished for once it opens. */
const RECOVERY_WINDOW = toMs("7 days");

/** A backup address whose recovery is under way. */
export interface Recovery extends SelectBackupEmail {
	opens_at: number;
	closes_at: number;
}

/** A recovery with the account it is for. */
export interface RecoveryWithSubject extends Recovery {
	subject: SelectSubject | null;
}

/** Whether a backup address has a recovery that is waiting or can be finished. */
export function isRecovering(row: SelectBackupEmail, now: number): row is Recovery {
	return row.opens_at !== null && row.closes_at !== null && row.closes_at > now;
}

export const BackupEmails = createModel(backupEmails, {
	generateId: generateUUID,

	methods: {
		/** The backup address of an account, or `null` when it has none. */
		findBySubjectId(subjectId: string): Promise<SelectBackupEmail | null> {
			return this.findBy({ subject_id: subjectId });
		},

		/**
		 * The account a backup address belongs to, as its row.
		 *
		 * @param address - An address already passed through `normalizeEmailAddress`.
		 */
		findByAddress(address: string): Promise<SelectBackupEmail | null> {
			return this.findBy({ address });
		},

		/** Gives an account its backup address, in place of the one it had. */
		async save(subjectId: string, address: string, now: number): Promise<void> {
			await this.deleteBySubjectId(subjectId);
			unwrap(await this.create({ subject_id: subjectId, address, verified_at: now }));
		},

		/** Takes an account's backup address away, answering whether it had one. */
		async deleteBySubjectId(subjectId: string): Promise<boolean> {
			return (await this.query().where({ subject_id: subjectId }).delete()).affectedRows === 1;
		},

		/**
		 * Starts the wait, or answers the recovery already under way, so asking again never moves
		 * its date.
		 *
		 * @returns The recovery, and whether this call started it.
		 */
		async startRecovery(row: SelectBackupEmail, now: number) {
			if (isRecovering(row, now)) return { recovery: row, started: false };
			let opensAt = now + RECOVERY_WAIT;
			let dates = { opens_at: opensAt, closes_at: opensAt + RECOVERY_WINDOW };
			unwrap(await this.update(row.id, dates));
			return { recovery: { ...row, ...dates }, started: true };
		},

		/** Ends a recovery and keeps the address, answering whether there was one to end. */
		async stopRecovery(recovery: Recovery): Promise<boolean> {
			let { affectedRows } = await this.query()
				.where({ id: recovery.id, opens_at: recovery.opens_at })
				.update({ opens_at: null, closes_at: null });
			return affectedRows === 1;
		},

		/** Every recovery still waiting, with its account, for the daily reminder. */
		async waiting(now: number): Promise<RecoveryWithSubject[]> {
			let rows = await this.query()
				.where(gt("opens_at", now))
				.orderBy("opens_at", "asc")
				.with({ subject: backupSubject })
				.all();
			return rows as RecoveryWithSubject[];
		},
	},
});

/** A backup address, as reads return it. */
export type BackupEmail = ModelRow<typeof BackupEmails>;

export default BackupEmails;
