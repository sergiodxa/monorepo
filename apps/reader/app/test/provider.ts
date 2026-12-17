/**
 * The identity provider as a test meets it: its discovery documents and key set answered
 * through MSW, and tokens signed with that key under either of the two names it signs as, so a
 * test presents the same credentials production does and the app verifies them for real.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestHandler } from "msw";

import { JWK, JWT } from "@sdxc/jwt";
import { generateUUID } from "@sdxc/uuid/v4";
import { http, HttpResponse } from "msw";

/** The origin the provider serves everything on, and its `iss` in an AI tool's access token. */
export const PROVIDER_ORIGIN = "https://auth.sergiodxa.com";

/** The `iss` the provider writes into ID tokens, logout tokens and security events. */
export const PROVIDER_ISSUER = "auth.sergiodxa.com";

/** The client id every test registers the app under. */
export const TEST_CLIENT_ID = "client-1";

/** A provider holding one signing key. */
export interface TestProvider {
	/** Answers the provider's discovery documents and key set; pass them to `setupServer`. */
	handlers: RequestHandler[];
	/** Signs `claims` as they are, under `typ` when the token kind has its own. */
	sign(claims: Record<string, unknown>, typ?: string): Promise<string>;
	/** The access token an AI tool presents at the MCP address. */
	toolToken(claims: { sub: string; scope: string } & Record<string, unknown>): Promise<string>;
}

/** Seconds since the epoch, as a JWT spells a moment. */
export function epoch(offsetSeconds = 0): number {
	return Math.floor(Date.now() / 1000) + offsetSeconds;
}

/** Creates a provider with a fresh key, so a token from another one fails verification. */
export async function createTestProvider(): Promise<TestProvider> {
	let key = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

	let endpoints = {
		authorization_endpoint: `${PROVIDER_ORIGIN}/authorize`,
		token_endpoint: `${PROVIDER_ORIGIN}/oauth/token`,
		jwks_uri: `${PROVIDER_ORIGIN}/.well-known/jwks.json`,
		end_session_endpoint: `${PROVIDER_ORIGIN}/oidc/logout`,
	};

	function sign(claims: Record<string, unknown>, typ = "JWT"): Promise<string> {
		return new JWT({ iat: epoch(), ...claims }).signWith(key.private, {
			alg: JWK.Algorithm.ES256,
			header: { typ, kid: key.id },
		});
	}

	return {
		handlers: [
			http.get(`${PROVIDER_ORIGIN}/.well-known/openid-configuration`, () =>
				HttpResponse.json({ issuer: PROVIDER_ISSUER, ...endpoints }),
			),
			http.get(`${PROVIDER_ORIGIN}/.well-known/oauth-authorization-server`, () =>
				HttpResponse.json({ issuer: PROVIDER_ORIGIN, ...endpoints }),
			),
			http.get(`${PROVIDER_ORIGIN}/.well-known/jwks.json`, () =>
				HttpResponse.json(JWK.toJSON([key])),
			),
		],
		sign,
		toolToken: (claims) =>
			sign({
				iss: PROVIDER_ORIGIN,
				aud: "https://reader.sergiodxa.com/mcp",
				client_id: "https://tool.example/client.json",
				exp: epoch(900),
				jti: generateUUID(),
				...claims,
			}),
	};
}
