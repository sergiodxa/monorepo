/**
 * Addresses no new account can take because they belong to one already, though nobody signs in
 * with them: one an account left days ago, which its owner can bring back, and the backup
 * address of an account. Every way to get an account with an address asks here first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthModels } from "~/app/models";

/** Why an address is taken: its account left it, or keeps it as its backup. */
export type ReservedAs = "left" | "backup";

/** The account an address belongs to, and as what. */
export interface Reservation {
	as: ReservedAs;
	subjectId: string;
}

/** The address has no account, and belongs to one already, so nobody signs up with it. */
export class ReservedAddressError extends Error {
	override name = "ReservedAddressError";

	/** @param as - What the other account has the address as. */
	constructor(readonly as: ReservedAs) {
		super("The address belongs to another account");
	}
}

/**
 * What an address is reserved as, or `null` when any account can take it.
 *
 * @param address - An address already passed through `normalizeEmailAddress`.
 */
export async function findReservation(
	models: AuthModels,
	address: string,
	now: number,
): Promise<Reservation | null> {
	let left = await models.emailChanges.findHolding(address, now);
	if (left) return { as: "left", subjectId: left.subject_id };
	let backup = await models.backupEmails.findByAddress(address);
	return backup ? { as: "backup", subjectId: backup.subject_id } : null;
}
