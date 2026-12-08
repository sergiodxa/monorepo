/**
 * RFC 9449 DPoP proofs: a `dpop+jwt` signed per request by the client's key, which travels
 * in the proof's header, so a server can hold an access token to the key it was bound to.
 * `DPoPProof.issue` builds one from the request and fills every claim the RFC requires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { generateUUID } from "@sdxc/uuid/v4";
import * as jose from "jose";

import { JWT } from "./jwt.js";

/** Milliseconds in a second, the factor between `iat` and `Date.now()`. */
const MS_PER_SECOND = 1000;

/**
 * The `ath` claim for an access token (RFC 9449 §4.2): base64url of its full SHA-256.
 *
 * @param accessToken - The access token, exactly as sent in `Authorization`.
 */
async function accessTokenHash(accessToken: string): Promise<string> {
	let digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(accessToken));
	return jose.base64url.encode(new Uint8Array(digest));
}

/**
 * The `htu` claim for a request URL: the URL without its query and fragment, as RFC 9449
 * §4.2 requires and a server compares against.
 *
 * @param url - The request URL.
 */
function targetUri(url: string | URL): string {
	let target = new URL(url);
	target.search = "";
	target.hash = "";
	return target.href;
}

/**
 * A DPoP proof's claims, typed `dpop+jwt` so a token of another kind never verifies as a
 * proof. Verify one with `DPoPProof.verifyEmbedded`, which answers the key it was signed by.
 */
export class DPoPProof extends JWT {
	static override type = "dpop+jwt";

	/** The HTTP method the proof was made for, from `htm`. */
	get method(): string | null {
		return this.parser.has("htm") ? this.parser.string("htm") : null;
	}

	/** The request URI the proof was made for, without query or fragment, from `htu`. */
	get uri(): string | null {
		return this.parser.has("htu") ? this.parser.string("htu") : null;
	}

	/** The hash of the access token the proof was sent beside, from `ath`. */
	get accessTokenHash(): string | null {
		return this.parser.has("ath") ? this.parser.string("ath") : null;
	}

	/** The server-provided nonce the proof carries. */
	get nonce(): string | null {
		return this.parser.has("nonce") ? this.parser.string("nonce") : null;
	}

	/**
	 * Signs a proof for one request with the key pair's own algorithm, any asymmetric one.
	 * A fresh `jti` and the current `iat` make every proof single-use; `htu` drops the
	 * URL's query and fragment, and `ath` hashes the access token when one is sent.
	 *
	 * @param keyPair - The client's DPoP key; a `JWK.KeyPair` fits.
	 * @param request - The request the proof travels with.
	 * @returns The compact proof, for the `DPoP` request header.
	 * @example
	 * let proof = await DPoPProof.issue(keyPair, { method: "GET", url, accessToken, nonce });
	 */
	static async issue(keyPair: JWT.EmbeddableKey, request: DPoPProof.Request): Promise<string> {
		let proof = new this({
			jti: generateUUID(),
			iat: Math.floor(Date.now() / MS_PER_SECOND),
			htm: request.method.toUpperCase(),
			htu: targetUri(request.url),
		});

		if (request.nonce !== undefined) proof.payload.nonce = request.nonce;
		if (request.accessToken !== undefined) {
			proof.payload.ath = await accessTokenHash(request.accessToken);
		}

		return await proof.signEmbedded(keyPair);
	}
}

export namespace DPoPProof {
	/** The request a proof is made for. */
	export interface Request {
		/** The HTTP method, upper-cased into `htm`. */
		method: string;
		/** The request URL; its query and fragment stay out of `htu`. */
		url: string | URL;
		/** The last nonce the server handed out in `DPoP-Nonce`, when it requires one. */
		nonce?: string;
		/** The access token sent beside the proof, hashed into `ath`. */
		accessToken?: string;
	}
}
