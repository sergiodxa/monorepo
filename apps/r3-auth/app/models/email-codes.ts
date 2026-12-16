/**
 * Email one-time codes: the code outstanding for an address and that address's send budget.
 * Every write that decides something is one conditional statement, so two requests racing
 * on the same row can never both spend a code or both pass the budget on D1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { lte } from "remix/data-table";

import type { SelectEmailCode } from "~/database/schema";

import { emailCodes } from "~/database/schema";

/** How long an issued code stays usable. */
export const EMAIL_CODE_TTL = toMs("10 minutes");

/** Wrong codes an issued code survives; the last one burns it. */
export const EMAIL_CODE_ATTEMPTS = 5;

/** The short send window: at most {@link BURST_LIMIT} codes to one address inside it. */
const BURST_WINDOW = toMs("15 minutes");
const BURST_LIMIT = 3;

/** The long send window: at most {@link DAY_LIMIT} codes to one address inside it. */
const DAY_WINDOW = toMs("1 day");
const DAY_LIMIT = 10;

/** Whether a code was stored for sending, or the address's send budget refused it. */
export type IssueOutcome = "issued" | "limited";

export const EmailCodes = createModel(emailCodes, {
	generateId: generateUUID,

	methods: {
		/** The row for an already-lowercased address, or `null` when none was ever requested. */
		findByAddress(emailAddress: string) {
			return this.findBy({ email_address: emailAddress });
		},

		/**
		 * Stores a new code for an address, replacing any outstanding one, when the address's
		 * budget has room. The budget is checked against the row as read and written only if
		 * the row is still that row, so a concurrent request loses as `limited`.
		 *
		 * @param digests - Digests of the code and of its browser's nonce; neither reaches the database readable.
		 * @param now - Epoch milliseconds the windows and the expiry are measured from.
		 */
		async issue(
			emailAddress: string,
			{ codeHash, nonceHash }: { codeHash: string; nonceHash: string },
			now: number,
		): Promise<IssueOutcome> {
			let row = await this.findBy({ email_address: emailAddress });

			if (!row) {
				let created = await this.create({
					email_address: emailAddress,
					code_hash: codeHash,
					nonce_hash: nonceHash,
					attempts: 0,
					expires_at: now + EMAIL_CODE_TTL,
					burst_started_at: now,
					burst_count: 1,
					day_started_at: now,
					day_count: 1,
				});
				return isFailure(created) ? "limited" : "issued";
			}

			let burstFresh = now - row.burst_started_at >= BURST_WINDOW;
			let dayFresh = now - row.day_started_at >= DAY_WINDOW;
			let burstCount = burstFresh ? 0 : row.burst_count;
			let dayCount = dayFresh ? 0 : row.day_count;

			if (burstCount >= BURST_LIMIT || dayCount >= DAY_LIMIT) return "limited";

			let result = await this.query()
				.where({
					id: row.id,
					burst_started_at: row.burst_started_at,
					burst_count: row.burst_count,
					day_started_at: row.day_started_at,
					day_count: row.day_count,
				})
				.update({
					code_hash: codeHash,
					nonce_hash: nonceHash,
					attempts: 0,
					expires_at: now + EMAIL_CODE_TTL,
					burst_started_at: burstFresh ? now : row.burst_started_at,
					burst_count: burstCount + 1,
					day_started_at: dayFresh ? now : row.day_started_at,
					day_count: dayCount + 1,
				});

			return result.affectedRows === 1 ? "issued" : "limited";
		},

		/**
		 * Counts a guess before its code is checked, so a burst of parallel guesses is never
		 * larger than the allowance.
		 *
		 * @returns Whether the guess may be checked; `false` means another one was first, or none are left.
		 */
		async reserveAttempt(row: SelectEmailCode): Promise<boolean> {
			if (row.attempts >= EMAIL_CODE_ATTEMPTS) return false;
			let result = await this.query()
				.where({ id: row.id, code_hash: row.code_hash, attempts: row.attempts })
				.update({ attempts: row.attempts + 1 });
			return result.affectedRows === 1;
		},

		/**
		 * Takes the code off the row, because it was typed or its last attempt was wrong. Exactly
		 * one of any number of simultaneous calls for the same code wins.
		 *
		 * @returns Whether this call took it.
		 */
		async spend(row: SelectEmailCode): Promise<boolean> {
			let result = await this.query()
				.where({ id: row.id, code_hash: row.code_hash })
				.update({ code_hash: null });

			return result.affectedRows === 1;
		},

		/**
		 * Deletes rows whose long send window is over in one statement. Such a row holds no
		 * live code, since a code lasts far less than the window, and deleting it only resets a
		 * budget that had already reset.
		 *
		 * @returns How many rows were removed.
		 */
		async deleteStale(now: number): Promise<number> {
			return (
				await this.query()
					.where(lte("day_started_at", now - DAY_WINDOW))
					.delete()
			).affectedRows;
		},
	},
});

/** A stored code row, as reads return it. */
export type EmailCode = ModelRow<typeof EmailCodes>;

export default EmailCodes;
