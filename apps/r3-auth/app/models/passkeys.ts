/**
 * Passkeys: the credentials a subject enrolled, found by the id an assertion carries, and
 * listed, renamed and removed only through the subject that owns them. Recording a use is a
 * conditional write on the counter, so two replays of one assertion cannot both succeed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";
import type { RegisteredPasskey } from "@sdxc/passkey/server";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";

import { passkeys } from "~/database/schema";

export const Passkeys = createModel(passkeys, {
	generateId: generateUUID,

	methods: {
		/** The passkey an assertion names by its base64url credential id, or `null`. */
		findByCredentialId(credentialId: string) {
			return this.findBy({ credential_id: credentialId });
		},

		/** One subject's passkeys, oldest first, the order the account page lists them in. */
		listBySubject(subjectId: string) {
			return this.query().where({ subject_id: subjectId }).orderBy("created_at", "asc").all();
		},

		/**
		 * Stores a credential the relying party verified, for the subject who enrolled it.
		 * The unique credential id makes enrolling the same key twice fail.
		 *
		 * @param name - What the account page lists it as until the subject renames it.
		 */
		enrol(subjectId: string, credential: RegisteredPasskey, name: string) {
			return this.create({
				subject_id: subjectId,
				credential_id: credential.id,
				public_key: credential.publicKey,
				algorithm: credential.algorithm,
				counter: credential.counter,
				transports: JSON.stringify(credential.transports),
				aaguid: credential.aaguid,
				backed_up: credential.backedUp ? 1 : 0,
				name,
				last_used_at: null,
				suspended_at: null,
			});
		},

		/**
		 * Records an accepted assertion's counter, only if the row still holds the counter
		 * the assertion was checked against.
		 *
		 * @returns Whether this call recorded it; `false` means another use won the race.
		 */
		async recordUse(row: { id: string; counter: number }, counter: number, now: number) {
			let result = await this.query()
				.where({ id: row.id, counter: row.counter })
				.update({ counter, last_used_at: now });
			return result.affectedRows === 1;
		},

		/** Stops a passkey from signing anyone in, after its counter went backwards. */
		async suspend(id: string, now: number): Promise<void> {
			await this.query().where({ id }).update({ suspended_at: now });
		},

		/** Renames one of a subject's passkeys; another subject's id changes nothing. */
		async rename(subjectId: string, id: string, name: string): Promise<boolean> {
			let result = await this.query().where({ id, subject_id: subjectId }).update({ name });
			return result.affectedRows === 1;
		},

		/** Removes one of a subject's passkeys; another subject's id removes nothing. */
		async remove(subjectId: string, id: string): Promise<boolean> {
			let result = await this.query().where({ id, subject_id: subjectId }).delete();
			return result.affectedRows === 1;
		},
	},
});

/** A stored passkey, as reads return it. */
export type Passkey = ModelRow<typeof Passkeys>;

export default Passkeys;
