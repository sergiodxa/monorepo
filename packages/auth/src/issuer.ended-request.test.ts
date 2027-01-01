/**
 * Executable specification for provider documents and tokens that were being fetched when their
 * request ended: the next request fetches them again and no visitor sees the lost one, on the
 * runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { setTimeout as sleep } from "node:timers/promises";

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** The provider every Worker here talks to. */
const PROVIDER = "https://auth.sergiodxa.com";

/** Asks one issuer and one service client, in the way each path names. */
const WORKER = `
	import { Issuer } from "./issuer.js";
	import { ServiceClient } from "./service-client.js";

	let issuer = new Issuer("${PROVIDER}");
	let service = new ServiceClient(issuer, { clientId: "client", clientSecret: "secret" });

	let work = {
		metadata: async () => (await issuer.metadata()).issuer,
		keys: async () => typeof (await issuer.keys()),
		rotated: async () => {
			let resolve = await issuer.keys();
			let key = await resolve({ alg: "ES256", kid: "second" }, {});
			return key.type;
		},
		token: () => service.token(),
	};

	export default {
		async fetch(request) {
			let [, name, cut] = new URL(request.url).pathname.split("/");
			if (cut === undefined) return new Response(await work[name]());
			work[name]().catch(() => {});
			return new Response("cut");
		},
	};
`;

/** A public key as a provider publishes it. */
async function publicKey(kid: string) {
	let pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
		"sign",
		"verify",
	]);
	return {
		...(await crypto.subtle.exportKey("jwk", pair.publicKey)),
		kid,
		alg: "ES256",
		use: "sig",
	};
}

/** A provider that takes 50 ms to answer, and lists its second key from the second read on. */
async function provider() {
	let first = await publicKey("first");
	let second = await publicKey("second");
	let asked: string[] = [];

	async function outbound(request: Request): Promise<Response> {
		let { pathname } = new URL(request.url);
		asked.push(pathname);
		await sleep(50);
		if (pathname === "/jwks") {
			let reads = asked.filter((path) => path === "/jwks").length;
			return Response.json({ keys: reads === 1 ? [first] : [first, second] });
		}
		if (pathname === "/token") {
			return Response.json({ access_token: "opaque", token_type: "Bearer", expires_in: 3600 });
		}
		return Response.json({
			issuer: PROVIDER,
			authorization_endpoint: `${PROVIDER}/authorize`,
			token_endpoint: `${PROVIDER}/token`,
			jwks_uri: `${PROVIDER}/jwks`,
		});
	}

	return { asked, outbound };
}

test.each([
	["metadata", PROVIDER],
	["keys", "function"],
	["token", "opaque"],
])("%s is fetched again after the request that was fetching it ended", async (name, expected) => {
	let { outbound } = await provider();
	await using worker = await runWorker(import.meta.dirname, WORKER, { outbound });
	await worker.get(`/${name}/cut`);

	expect(await worker.get(`/${name}`)).toBe(expected);
	expect(await worker.get(`/${name}`)).toBe(expected);
});

test("keys and tokens are fetched again when only their own request was cut", async () => {
	let { outbound } = await provider();
	await using worker = await runWorker(import.meta.dirname, WORKER, { outbound });
	await worker.get("/metadata");
	await worker.get("/token/cut");
	await worker.get("/keys/cut");

	expect(await worker.get("/token")).toBe("opaque");
	expect(await worker.get("/keys")).toBe("function");
});

test("a rotated key is found after the request that was refreshing the set ended", async () => {
	let { outbound } = await provider();
	await using worker = await runWorker(import.meta.dirname, WORKER, { outbound });
	await worker.get("/keys");
	await worker.get("/rotated/cut");

	expect(await worker.get("/rotated")).toBe("public");
});
