/**
 * Who an AI tool says it is: the metadata document published at the address it uses as its
 * `client_id`. Only a public https address is read, without following redirects, and a copy is kept
 * for as long as the tool's own cache headers allow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Hex, sha256 } from "@sdxc/crypto";
import { toMs } from "@sdxc/duration";
import { parseTargetedPolicy } from "@sdxc/http/cache";
import { follow, readText, release } from "@sdxc/outbound";
import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { isClientIdentifierUrl, parse } from "@sdxc/well-known/client-id-metadata-document";
import { env } from "cloudflare:workers";
import * as s from "remix/data-schema";

import { AGENT_NAME_MAX_LENGTH } from "~/config/agents";
import { ISSUER_HOST } from "~/config/oidc";

const KEY_PREFIX = "agent-document:";

/** More than a document of this kind needs. */
const MAX_BYTES = 5 * 1024;

/** Covers the request and its body, since a person is waiting for the page. */
const READ_TIMEOUT = "5 seconds";

/** The bounds put on the time a tool asks its document to be kept, in seconds. */
const MIN_AGE = toMs("5 minutes") / 1000;
const MAX_AGE = toMs("1 day") / 1000;

/** Hosts that only ever mean the computer the browser runs on (RFC 8252 §7.3). */
const LOOPBACK_HOSTS: readonly string[] = ["localhost", "127.0.0.1", "[::1]"];

/** Characters that are invisible or reorder the text around them. */
const UNSAFE_CHARACTERS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu;

const AGENT_SCHEMA = s.object({
	id: s.string(),
	name: s.string(),
	redirectUris: s.array(s.string()),
	/** Whether its document says it renews its access. */
	renews: s.boolean(),
});

/** A tool as its document describes it. `name` is its own claim; the host of `id` is proved. */
export type Agent = s.InferOutput<typeof AGENT_SCHEMA>;

/** Why a tool cannot be used, for the log. */
export class AgentDocumentError extends Error {
	override readonly name = "AgentDocumentError";
}

/** Whether a `client_id` is a document's address, and so names a tool and no registered app. */
export function isAgentId(value: string | null | undefined): value is string {
	return value !== null && value !== undefined && /^https:/i.test(value);
}

/** The host a tool is known by, which is the part of it nobody else can claim. */
export function agentHost(agentId: string): string {
	return new URL(agentId).host;
}

/** Whether an address leads to a program on the person's own computer. */
export function isLoopback(address: string): boolean {
	let url = URL.parse(address);
	return url?.protocol === "http:" && LOOPBACK_HOSTS.includes(url.hostname);
}

/**
 * Whether a tool may be answered at an address: one its document lists, exactly. A program on the
 * person's computer picks a free port each time, so the port alone may differ there.
 */
export function acceptsRedirect(agent: Agent, address: string): boolean {
	if (!isLoopback(address)) {
		return URL.parse(address)?.protocol === "https:" && agent.redirectUris.includes(address);
	}
	let portless = withoutPort(address);
	return agent.redirectUris.some((uri) => isLoopback(uri) && withoutPort(uri) === portless);
}

function withoutPort(address: string): string {
	let url = new URL(address);
	url.port = "";
	return url.href;
}

/** Reads a tool's document, from the copy kept when there is one. */
export async function readAgent(agentId: string): Promise<Result<Agent, AgentDocumentError>> {
	if (!isClientIdentifierUrl(agentId)) return refuse("The client_id is not a document's address");
	if (new URL(agentId).host === new URL(ISSUER_HOST).host) return refuse("It names this server");

	let key = `${KEY_PREFIX}${Hex.encode(unwrap(await sha256(agentId)))}`;
	let kept = await env.KV.get(key);
	if (kept) {
		let parsed = await validate(JSON.parse(kept) as Record<string, unknown>, AGENT_SCHEMA);
		if (!isFailure(parsed)) return success(parsed.data);
	}

	let followed = await follow(agentId, {
		headers: { Accept: "application/json", "User-Agent": "auth.sergiodxa.com" },
		timeout: READ_TIMEOUT,
		maxRedirects: 0,
		ports: "default",
		resolve: true,
	});
	if (isFailure(followed)) return refuse(followed.error.message, followed.error);

	let { response } = followed.data;
	if (response.status !== 200) {
		release(response.body);
		return refuse(`The document answered ${response.status}`);
	}

	let body = await readText(response, { maxBytes: MAX_BYTES });
	if (isFailure(body)) return refuse(body.error.message, body.error);

	let document = parse(body.data.text, { clientId: agentId });
	if (isFailure(document)) return refuse(document.error.message, document.error);
	if (document.data.tokenEndpointAuthMethod !== "none") {
		return refuse(`${document.data.tokenEndpointAuthMethod} is not supported`);
	}

	let agent: Agent = {
		id: agentId,
		name: shownName(document.data.clientName?.value) ?? agentHost(agentId),
		redirectUris: document.data.redirectUris,
		renews: document.data.grantTypes.includes("refresh_token"),
	};

	let expirationTtl = keptFor(response.headers.get("Cache-Control"));
	if (expirationTtl > 0) await env.KV.put(key, JSON.stringify(agent), { expirationTtl });
	return success(agent);
}

/** The name on one line, cut to length, or `null` when nothing is left of it. */
function shownName(name: string | undefined): string | null {
	let line = (name ?? "").replace(UNSAFE_CHARACTERS, " ").replace(/\s+/g, " ").trim();
	return line.slice(0, AGENT_NAME_MAX_LENGTH).trim() || null;
}

/** Seconds to keep a document for; `0` when the tool asked for none. */
function keptFor(cacheControl: string | null): number {
	let policy = parseTargetedPolicy(cacheControl);
	if (policy?.noStore) return 0;
	return Math.min(MAX_AGE, Math.max(MIN_AGE, policy?.maxAge ?? 0));
}

function refuse(message: string, cause?: unknown): Result<never, AgentDocumentError> {
	return failure(new AgentDocumentError(message, { cause }));
}
