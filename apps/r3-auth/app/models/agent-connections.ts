/**
 * AI tools a person connected to an app: what each may do there, the refresh token it renews with,
 * and when it stops working by itself. Only hashes of its tokens are kept, and each renewal replaces
 * the token, so a stolen one is noticed the next time either holder uses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { randomToken } from "@sdxc/crypto";
import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, lte } from "remix/data-table";

import type { SelectAgentConnection, SelectClient } from "~/database/schema";

import { hashRefreshToken } from "~/app/models/sessions";
import { AGENT_CONNECTION_TTL, AGENT_REUSE_GRACE } from "~/config/agents";
import { agentClient, agentConnections } from "~/database/schema";

/** A connection with the app it reaches. */
export interface AgentConnectionWithApp extends SelectAgentConnection {
	client: SelectClient | null;
}

/** How a renewal ended: with a new token, or refused because the token was replaced or unknown. */
export type AgentRenewal =
	| { status: "renewed"; connection: AgentConnectionWithApp; refreshToken: string }
	| { status: "replaced"; ended: AgentConnectionWithApp | null }
	| { status: "unknown" };

export const AgentConnections = createModel(agentConnections, {
	generateId: generateUUID,

	scopes: {
		/** Connections that still work. */
		active: (query) => query.where(gt("expires_at", Date.now())),
		/** Connections nobody used in time, which the daily sweep removes. */
		expired: (query) => query.where(lte("expires_at", Date.now())),
	},

	methods: {
		/** The tools a person connected that still work, newest first, each with its app. */
		async findBySubjectId(subjectId: string): Promise<AgentConnectionWithApp[]> {
			return await this.active()
				.where({ subject_id: subjectId })
				.orderBy("created_at", "desc")
				.with({ client: agentClient })
				.all();
		},

		/**
		 * Gives a connection its first refresh token. The returned value is the one copy.
		 *
		 * @returns The token, or `null` when the connection is gone.
		 */
		async issueRefreshToken(id: string): Promise<string | null> {
			let token = randomToken();
			let { affectedRows } = await this.query()
				.where({ id })
				.update({
					refresh_token_hash: await hashRefreshToken(token),
					expires_at: Date.now() + AGENT_CONNECTION_TTL,
				});
			return affectedRows === 0 ? null : token;
		},

		/**
		 * Swaps a refresh token for a new one, in a single statement that only one of two callers
		 * can win. A token replaced more than {@link AGENT_REUSE_GRACE} ago ends its connection.
		 *
		 * @param agentId - The tool presenting it, which must be the one it was given to.
		 */
		async renew(token: string, agentId: string): Promise<AgentRenewal> {
			let now = Date.now();
			let hash = await hashRefreshToken(token);
			let next = randomToken();

			let { affectedRows } = await this.active()
				.where({ refresh_token_hash: hash, agent_id: agentId })
				.update({
					refresh_token_hash: await hashRefreshToken(next),
					previous_token_hash: hash,
					renewed_at: now,
					expires_at: now + AGENT_CONNECTION_TTL,
				});

			let replaced = await this.query()
				.where({ previous_token_hash: hash, agent_id: agentId })
				.with({ client: agentClient })
				.first();
			if (!replaced) return { status: "unknown" };
			if (affectedRows > 0) {
				return { status: "renewed", connection: replaced, refreshToken: next };
			}

			if (now - replaced.renewed_at <= AGENT_REUSE_GRACE)
				return { status: "replaced", ended: null };
			await this.delete(replaced.id);
			return { status: "replaced", ended: replaced };
		},

		/** Ends the connection a tool's refresh token belongs to, answering it, or `null` for none. */
		async takeByRefreshToken(token: string, agentId: string) {
			let hash = await hashRefreshToken(token);
			let held = await this.findBy({ refresh_token_hash: hash, agent_id: agentId });
			if (held) await this.delete(held.id);
			return held;
		},

		/** Ends one of a person's connections; an id of someone else's matches nothing. */
		async deleteBySubjectAndId(subjectId: string, id: string): Promise<number> {
			return (await this.query().where({ subject_id: subjectId, id }).delete()).affectedRows;
		},

		/** Ends every connection of a person, answering how many. */
		async deleteBySubjectId(subjectId: string): Promise<number> {
			return (await this.query().where({ subject_id: subjectId }).delete()).affectedRows;
		},

		/** Ends every connection of a person to one app, answering how many. */
		async deleteBySubjectAndClient(subjectId: string, clientId: string): Promise<number> {
			let held = this.query().where({ subject_id: subjectId, client_id: clientId });
			return (await held.delete()).affectedRows;
		},
	},
});

/** A connected tool, as reads return it. */
export type AgentConnection = ModelRow<typeof AgentConnections>;

export default AgentConnections;
