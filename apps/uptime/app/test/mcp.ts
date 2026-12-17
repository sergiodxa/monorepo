/**
 * Calls the Uptime MCP endpoint the way a client does, through a router that mounts the same
 * caller and ability chain as production, so a tool test asserts what an agent sees:
 * the answer's JSON, or the error text a refused call carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { database } from "@sdxc/database-middleware";
import featureFlags from "@sdxc/flags/middleware/router";
import { LATEST_PROTOCOL_VERSION, MetaKey } from "@sdxc/mcp/server";
import { isSuccess, unwrap, wrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { asyncContext } from "remix/middleware/async-context";
import { createRouter } from "remix/router";
import { vi } from "vitest";

import type { ApiKeyScope, SelectTeam } from "~/database/schema";

import { mcpAccess } from "~/app/http/middleware/mcp-access";
import models from "~/app/http/middleware/models";
import requireMcpCaller from "~/app/http/middleware/require-mcp-caller";
import { flags } from "~/app/initializers/flags";
import mcp from "~/app/initializers/mcp";
import { bindModels } from "~/app/test/models";
import { teams } from "~/database/schema";
import routes from "~/routes/web";

/**
 * Listing tools loads every handler, the ping tools' socket module included, which only
 * workerd provides; a tool test opens no socket, so reaching one fails the test.
 */
vi.doMock("cloudflare:sockets", () => ({
	connect: () => {
		throw new Error("An MCP tool test opened a socket");
	},
}));

/** The JSON-RPC body `/mcp` answers with, narrowed to what tool tests read. */
export interface McpBody {
	result?: {
		tools?: Array<{ name: string; description?: string }>;
		content?: Array<{ text?: string }>;
		isError?: boolean;
	};
	error?: { message?: string };
}

/** What one `tools/call` answered: the parsed JSON text, the raw text, and whether it failed. */
export interface ToolAnswer {
	isError: boolean;
	text: string;
	/** The text parsed as JSON, `undefined` when it is not JSON. */
	json: unknown;
}

/** Seeds a team for a tool to act on. */
export async function seedTeam(db: Database): Promise<SelectTeam> {
	return await db.create(
		teams,
		{
			id: generateUUID(),
			owner_id: generateUUID(),
			name: "Acme",
			slug: `acme-${generateUUID()}`,
			logo: null,
		},
		{ touch: true, returnRow: true },
	);
}

/**
 * Issues an API key for `teamId` with `scopes`, `mcp` included by the caller when the call
 * should reach the endpoint.
 *
 * @returns The plain key a client sends as its bearer token
 */
export async function seedKey(
	db: Database,
	teamId: string,
	scopes: ApiKeyScope[],
): Promise<string> {
	let issued = unwrap(
		await bindModels(db).apiKeys.issue(teamId, { name: "agent", scopes, expires_at: null }),
	);
	return issued.key;
}

/**
 * Sends one JSON-RPC request to `/mcp` and returns the HTTP response, for a test about the
 * request being accepted at all.
 *
 * @param credential - An API key or an access token, `null` to send none
 * @param method - `tools/list`, `tools/call` and the like
 * @param params - The request's params; `_meta` is added
 */
export async function postMcp(
	db: Database,
	credential: string | null,
	method: string,
	params: Record<string, unknown> = {},
): Promise<Response> {
	let headers: Record<string, string> = {
		"Content-Type": "application/json",
		"MCP-Protocol-Version": LATEST_PROTOCOL_VERSION,
		"Mcp-Method": method,
	};
	if (credential !== null) headers.Authorization = `Bearer ${credential}`;
	if (typeof params.name === "string") headers["Mcp-Name"] = params.name;

	let router = createRouter({
		middleware: [asyncContext(), database(db), models(), featureFlags(flags)],
	});
	router.map(routes.mcp.action, {
		middleware: [requireMcpCaller, mcpAccess],
		handler: (ctx) => mcp.fetch(ctx),
	});
	return router.fetch(
		new Request(`https://uptime.test${routes.mcp.action.href()}`, {
			method: "POST",
			headers,
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method,
				params: {
					...params,
					_meta: {
						[MetaKey.ProtocolVersion]: LATEST_PROTOCOL_VERSION,
						[MetaKey.ClientCapabilities]: {},
					},
				},
			}),
		}),
	);
}

/**
 * Sends one JSON-RPC request to `/mcp` with `credential` and returns the decoded body.
 *
 * @param method - `tools/list`, `tools/call` and the like
 * @param params - The request's params; `_meta` is added
 */
export async function sendMcp(
	db: Database,
	credential: string,
	method: string,
	params: Record<string, unknown> = {},
): Promise<McpBody> {
	let response = await postMcp(db, credential, method, params);
	return (await response.json()) as McpBody;
}

/**
 * Calls one tool and reads its answer.
 *
 * @param name - The tool's MCP name, such as `get_status_page_theme`
 * @param args - The tool's arguments
 */
export async function callTool(
	db: Database,
	key: string,
	name: string,
	args: Record<string, unknown> = {},
): Promise<ToolAnswer> {
	let body = await sendMcp(db, key, "tools/call", { name, arguments: args });
	let text = body.result?.content?.[0]?.text ?? body.error?.message ?? "";
	let parsed = wrap(() => JSON.parse(text) as unknown);
	return {
		isError: body.result?.isError === true || body.error !== undefined,
		text,
		json: isSuccess(parsed) ? parsed.data : undefined,
	};
}
