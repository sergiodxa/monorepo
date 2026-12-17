/**
 * The secrets each client authenticates with. A client can hold several at once, so a new one
 * is put to work before the old one is revoked, and the last use recorded on each says when
 * revoking it is safe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { randomToken } from "@sdxc/crypto";
import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { generateUUID } from "@sdxc/uuid/v7";
import { and, eq, isNull, lte, or, sql } from "remix/data-table";

import type { SelectClientSecret } from "~/database/schema";

import { clientSecrets } from "~/database/schema";

/** Longest name a secret may carry. */
export const CLIENT_SECRET_NAME_MAX_LENGTH = 64;

/** What the secret a client is registered with is called. */
export const FIRST_CLIENT_SECRET_NAME = "Default";

/** How stale a recorded use gets before another one is written, which bounds writes per secret. */
export const CLIENT_SECRET_USE_INTERVAL = toMs("5 minutes");

export const ClientSecrets = createModel(clientSecrets, {
	generateId: generateUUID,

	methods: {
		/** A client's secrets, newest first. */
		listByClient(clientId: string) {
			return this.query()
				.where({ client_id: clientId })
				.orderBy("created_at", "desc")
				.orderBy("id", "desc")
				.all();
		},

		/** The secret a client was given last, or `null` when it has none. */
		async newest(clientId: string): Promise<SelectClientSecret | null> {
			return (await this.listByClient(clientId))[0] ?? null;
		},

		/**
		 * The secrets nobody used since an instant whose client has used another one since, so
		 * revoking one is unlikely to lock its client out. The longest unused come first.
		 */
		async idle(before: number, limit: number): Promise<SelectClientSecret[]> {
			let rows = await this.query().orderBy("created_at", "asc").all();
			let inUse = new Set(
				rows.filter((row) => (row.last_used_at ?? 0) >= before).map((row) => row.client_id),
			);
			let lastSign = (row: SelectClientSecret) => row.last_used_at ?? row.created_at;
			return rows
				.filter((row) => lastSign(row) < before && inUse.has(row.client_id))
				.sort((a, b) => lastSign(a) - lastSign(b))
				.slice(0, limit);
		},

		/**
		 * Gives a client another secret; the ones it has keep working. The created row is where
		 * a caller reads the value to reveal it.
		 */
		issue(clientId: string, name: string) {
			return this.create({
				client_id: clientId,
				name,
				secret: randomToken(),
				last_used_at: null,
			});
		},

		/**
		 * Records that a secret authenticated its client. A use within
		 * {@link CLIENT_SECRET_USE_INTERVAL} of the recorded one leaves the row as it is.
		 *
		 * @param secret - The secret as it was read to be compared, which spares a busy client the statement.
		 */
		async recordUse(
			secret: Pick<SelectClientSecret, "id" | "last_used_at">,
			now: number,
		): Promise<void> {
			let stale = now - CLIENT_SECRET_USE_INTERVAL;
			if (secret.last_used_at !== null && secret.last_used_at > stale) return;

			await this.query()
				.where(and(eq("id", secret.id), or(isNull("last_used_at"), lte("last_used_at", stale))))
				.update({ last_used_at: now });
		},

		/**
		 * Revokes one of a client's secrets unless it is the only one left. One statement decides
		 * and deletes, so two revocations at once still leave the client a secret.
		 *
		 * @returns Whether it was revoked; `false` for the last secret or one the client does not hold.
		 */
		async revoke(clientId: string, id: string): Promise<boolean> {
			let result = await this.db.exec(sql`
				delete from "client_secrets"
				where "id" = ${id}
					and "client_id" = ${clientId}
					and (select count(*) from "client_secrets" where "client_id" = ${clientId}) > 1
			`);
			return result.affectedRows === 1;
		},
	},
});

/** A client's secret, as reads return it. */
export type ClientSecret = ModelRow<typeof ClientSecrets>;

export default ClientSecrets;
