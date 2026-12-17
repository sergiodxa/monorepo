/**
 * Covers the legal pages and the places that lead to them, since every account is created under
 * their text and an app's directory reads their addresses from discovery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";

import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import routes from "~/routes/web";

let app: TestApp;

beforeEach(async () => {
	app = await createTestApp();
});

/** Requests one of this server's pages. */
async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(ORIGIN + path));
}

describe("legal pages", () => {
	test("says who checks the pictures, to someone signed out", async () => {
		let response = await get(routes.legal.privacy.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Privacy policy</h1>");
		expect(html).toContain(`href="${routes.legal.terms.href()}"`);
	});

	test("shows the terms, which lead to the policy", async () => {
		let response = await get(routes.legal.terms.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Terms of service</h1>");
		expect(html).toContain(`href="${routes.legal.privacy.href()}"`);
	});

	test("say that pictures are checked only while they are", async () => {
		let unchecked = await (await get(routes.legal.privacy.href())).text();
		app = await createTestApp({ mediaSafety: new MemoryMediaSafety() });
		let checked = await (await get(routes.legal.privacy.href())).text();

		expect(unchecked).not.toContain("Arachnid Shield");
		expect(unchecked).not.toContain("{picture check}");
		expect(checked).toContain("Arachnid Shield");
	});

	test("say that Turnstile checks people only while it does", async () => {
		let unchecked = await (await get(routes.legal.privacy.href())).text();
		app = await createTestApp({ botCheck: true });
		let checked = await (await get(routes.legal.privacy.href())).text();

		expect(unchecked).not.toContain("Turnstile");
		expect(unchecked).not.toContain("{bot check}");
		expect(checked).toContain("Cloudflare Turnstile");
	});

	test("are named by discovery", async () => {
		let response = await get(routes.wellKnown.openidConfiguration.href());

		expect(await response.json()).toMatchObject({
			op_policy_uri: "https://auth.sergiodxa.com/legal/privacy",
			op_tos_uri: "https://auth.sergiodxa.com/legal/terms",
		});
	});

	test("are linked from the person's menu on every signed-in page", async () => {
		await signIn(app, await seed(app));

		let page = await (await get(routes.account.profile.href())).text();
		let html = page.slice(page.indexOf('id="viewer-menu"'), page.indexOf("</aside>"));

		expect(html).toContain(`href="${routes.legal.privacy.href()}"`);
		expect(html).toContain(`href="${routes.legal.terms.href()}"`);
	});
});
