/**
 * Shapes a connected AI tool for the account area: the name it gave itself beside the host that
 * proves where it is from, and what it may do in which app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";

import type { AppContext } from "~/app/initializers/router";
import type { AgentConnectionWithApp } from "~/app/models/agent-connections";
import type { AgentScope } from "~/app/services/agent-scopes";

import { agentHost } from "~/app/services/agent-document";

/** One connected tool, ready to render. */
export interface AgentRow {
	/** What a disconnect form posts back. */
	id: string;
	name: string;
	/** Where it is from and which app it uses. */
	facts: string[];
	/** What it may do there, each in the app's own words. */
	permissions: string[];
	connectedOn: string;
	/** The confirmation that disconnects it, naming it. */
	confirmation: { title: string; description: string };
}

/**
 * Maps a connection onto its row. A tool named after its host is not described by it again.
 *
 * @param offered - The permissions its app offers now; one it stopped offering is left out.
 */
export function toAgentRow(
	ctx: AppContext,
	connection: AgentConnectionWithApp,
	offered: AgentScope[],
): AgentRow {
	let t = ctx.intl.t;
	let agent = connection.agent_name;
	let host = agentHost(connection.agent_id);
	let app = connection.client?.name ?? connection.client_id;
	let facts = [t("grants.agents.uses", { app })];
	let given = connection.scope.split(" ");
	let permissions = offered.filter(({ name }) => given.includes(name)).map(({ label }) => label);
	let date = formatParts(new Date(connection.created_at), {
		locale: ctx.locale,
		timeZone: "UTC",
		year: "numeric",
		month: "short",
		day: "numeric",
	})
		.map((part) => part.value)
		.join("");

	return {
		id: connection.id,
		name: agent,
		facts: agent === host ? facts : [host, ...facts],
		permissions,
		connectedOn: t("grants.agents.connectedOn", { date }),
		confirmation: {
			title: t("grants.agents.confirm.title", { agent }),
			description: t("grants.agents.confirm.description", { app }),
		},
	};
}
