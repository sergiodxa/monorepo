/**
 * The identity provider every auth role in this app talks to: the browser login, the
 * service-to-service reads, and the ID-token verification all measure themselves against
 * one issuer, whose discovery document and key set are read through the KV cache.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Issuer } from "@sdxc/auth/issuer";
import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { env, waitUntil } from "cloudflare:workers";

/** Origin the provider serves its discovery document and every endpoint on. */
const AUTH_ORIGIN = "https://auth.sergiodxa.com";

/**
 * The `iss` the provider writes into every token it signs and publishes as its
 * discovery `issuer`. It is the bare host, and a verification compares it byte for
 * byte, so it stands apart from the origin the documents are served from.
 */
const AUTH_IDENTIFIER = "auth.sergiodxa.com";

/**
 * Where a copy of the provider runs on this machine, when `LOCAL_AUTH_ORIGIN` names one. A
 * deployed build always answers `undefined`, so it only ever reaches the real provider.
 */
function localOrigin(): string | undefined {
	if (!import.meta.env.DEV || !Reflect.has(env, "LOCAL_AUTH_ORIGIN")) return undefined;
	let origin: unknown = Reflect.get(env, "LOCAL_AUTH_ORIGIN");
	return typeof origin === "string" && origin !== "" ? origin : undefined;
}

/**
 * The origin a person's browser reaches the provider on, for a link to a page of theirs there.
 *
 * @example new URL("/portal", authOrigin());
 */
export function authOrigin(): string {
	return localOrigin() ?? AUTH_ORIGIN;
}

/**
 * The provider's documents as a copy of it running on this machine answers them, for trying a
 * whole sign-in locally: `LOCAL_AUTH_ORIGIN` in `.dev.vars` says where it runs. Its tokens name
 * the same issuers as the real ones.
 *
 * @param identifier - The issuer the copy writes into the tokens being checked
 */
function localMetadata(identifier: string): Issuer.Metadata | undefined {
	let origin = localOrigin();
	if (origin === undefined) return undefined;

	return {
		issuer: identifier,
		authorization_endpoint: new URL("/authorize", origin).href,
		token_endpoint: new URL("/oauth/token", origin).href,
		jwks_uri: new URL("/.well-known/jwks.json", origin).href,
		userinfo_endpoint: new URL("/userinfo", origin).href,
		revocation_endpoint: new URL("/oauth/revoke", origin).href,
		end_session_endpoint: new URL("/oidc/logout", origin).href,
		authorization_response_iss_parameter_supported: true,
	};
}

/**
 * The same provider as the server AI tools sign a person in with, which names itself by its full
 * origin and publishes its endpoints as OAuth metadata (RFC 8414). Only the access tokens
 * presented at the MCP address are measured against it.
 *
 * @example new ResourceServer(agentIssuer(), { resource: "https://uptime.example.com/mcp" });
 */
export function agentIssuer(): Issuer {
	return Issuer.for(AUTH_ORIGIN, {
		discovery: "oauth",
		metadata: localMetadata(AUTH_ORIGIN),
		cache: new WorkerKVCache(env.KV, { waitUntil }),
	});
}

/**
 * The shared issuer, backed by the KV namespace so a cold isolate reuses the discovery
 * document and key set another one already paid for.
 *
 * @returns The issuer every relying party, service client, and verifier is built on.
 * @example let keys = await issuer().keys();
 */
export function issuer(): Issuer {
	return Issuer.for(AUTH_ORIGIN, {
		identifier: AUTH_IDENTIFIER,
		metadata: localMetadata(AUTH_IDENTIFIER),
		cache: new WorkerKVCache(env.KV, { waitUntil }),
	});
}
