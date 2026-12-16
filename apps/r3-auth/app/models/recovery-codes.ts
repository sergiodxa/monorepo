/**
 * The recovery codes each subject has left, stored as keyed digests. A code works once:
 * spending it deletes its row, so counting rows counts the codes that still work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";

import { recoveryCodes } from "~/database/schema";

export const RecoveryCodes = createModel(recoveryCodes, {
	generateId: generateUUID,

	methods: {
		/** How many codes a subject has left. */
		async countBySubject(subjectId: string): Promise<number> {
			return await this.query().where({ subject_id: subjectId }).count();
		},

		/** Replaces every code a subject has, so an older printed list stops working at once. */
		async replace(subjectId: string, codeHashes: string[]): Promise<void> {
			await this.removeBySubject(subjectId);
			for (let hash of codeHashes) {
				unwrap(await this.create({ subject_id: subjectId, code_hash: hash }));
			}
		},

		/**
		 * Spends one code. Of simultaneous submissions of the same code, exactly one wins.
		 *
		 * @returns Whether this call spent it.
		 */
		async spend(subjectId: string, codeHash: string): Promise<boolean> {
			let result = await this.query()
				.where({ subject_id: subjectId, code_hash: codeHash })
				.delete();
			return result.affectedRows === 1;
		},

		/** Deletes every code a subject has left. */
		async removeBySubject(subjectId: string): Promise<void> {
			await this.query().where({ subject_id: subjectId }).delete();
		},
	},
});

/** A recovery code that still works, as reads return it. */
export type RecoveryCode = ModelRow<typeof RecoveryCodes>;

export default RecoveryCodes;
