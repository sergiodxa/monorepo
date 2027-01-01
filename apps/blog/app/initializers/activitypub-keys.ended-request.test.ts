/**
 * Executable specification for a signing key that was being read when its
 * request ended: the next delivery reads it again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../test/ended-request";

/** Reads the actor's keys, whose first read a request to `/cut` starts and leaves behind. */
const WORKER = `
	import { BlogKeyProvider } from "./activitypub-keys";
	import { ACTOR_ID } from "~/config/activitypub";

	let reads = 0;

	async function pem() {
		let pair = await crypto.subtle.generateKey(
			{
				name: "RSASSA-PKCS1-v1_5",
				modulusLength: 2048,
				publicExponent: new Uint8Array([1, 0, 1]),
				hash: "SHA-256",
			},
			true,
			["sign", "verify"],
		);
		let bytes = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
		let body = btoa(String.fromCharCode(...bytes)).replace(/(.{64})/g, "$1\\n");
		return "-----BEGIN PRIVATE KEY-----\\n" + body + "\\n-----END PRIVATE KEY-----";
	}

	let provider = new BlogKeyProvider(async () => {
		reads += 1;
		await new Promise((resolve) => setTimeout(resolve, reads === 1 ? 60_000 : 0));
		return await pem();
	});

	export default {
		async fetch(request) {
			let keys = provider.keysOf(ACTOR_ID);
			if (new URL(request.url).pathname === "/cut") {
				keys.catch(() => {});
				return new Response("cut");
			}
			let { status, data } = await keys;
			return new Response([status, data !== null, reads].join(" "));
		},
	};
`;

test("the key is read again after the request that was reading it ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("success true 2");
	expect(await worker.get("/")).toBe("success true 2");
});
