/**
 * Executable specification for an email whose template was loading when its request ended: the next
 * send composes it, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Renders one lazily mapped email per request. */
const WORKER = `
	import * as s from "@remix-run/data-schema";
	import { isFailure } from "@sdxc/result";
	import { createEmail, createMail, email, emails, lazy } from "./index.js";

	let declared = emails({ welcome: email({ props: s.object({}) }) });
	let loads = 0;
	let mail = createMail();
	mail.map(declared.welcome, lazy(async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return { default: createEmail(declared.welcome, { subject: () => "Hello", body: () => () => "Hi" }) };
	}));

	async function answer() {
		let rendered = await mail.render(declared.welcome, { props: {} });
		if (isFailure(rendered)) return String(rendered.error.cause ?? rendered.error);
		return rendered.data.subject + " after " + loads + " loads";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("an email renders after the request that was loading its template ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("Hello after 2 loads");
	expect(await worker.get("/")).toBe("Hello after 2 loads");
});
