/**
 * Executable specification for an issuer's keys that were downloading when their request ended: the
 * next request downloads them again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { setTimeout as sleep } from "node:timers/promises";

import { Hex } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

import { TOKEN_KEY } from "./fixtures/rfc-vectors.js";
import { toPaddedBase64Url } from "./lib/wire.js";

/** Reads the issuer's keys once per request, from one instance. */
const WORKER = `
	import { isFailure } from "@sdxc/result";
	import { IssuerDirectory } from "./directory.js";

	let directory = new IssuerDirectory({ issuer: "issuer.example.com" });

	async function answer() {
		let keys = await directory.keys();
		return isFailure(keys) ? keys.error.message : keys.data.length + " key";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("an issuer's keys download again after the request that was downloading them ended", async () => {
	let tokenKey = toPaddedBase64Url(unwrap(Hex.decode(TOKEN_KEY)));
	await using worker = await runWorker(import.meta.dirname, WORKER, {
		async outbound() {
			await sleep(50);
			return Response.json({
				"issuer-request-uri": "/token-request",
				"token-keys": [{ "token-type": 2, "token-key": tokenKey }],
			});
		},
	});
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("1 key");
	expect(await worker.get("/")).toBe("1 key");
});
