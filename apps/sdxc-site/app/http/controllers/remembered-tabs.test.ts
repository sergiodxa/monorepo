/**
 * Tests for the code tab a page renders from the reader's cookie. The point of reading it
 * on the server is that the first paint is already the reader's choice, so these assertions
 * are against the markup a request answers with rather than what a script does afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

/** What a browser sends once the reader has switched an install line to bun. */
const CHOSE_BUN = { cookie: "ui-code-tabs.package-manager=bun" };

/**
 * The radio standing for one manager, as the page rendered it.
 *
 * @param body - The rendered page.
 * @param manager - The manager the radio stands for.
 * @returns The `input` element's markup.
 */
function control(body: string, manager: string): string {
	let match = body.match(new RegExp(`<input[^>]*value="${manager}"[^>]*>`));
	expect(match).not.toBeNull();
	return match?.[0] ?? "";
}

describe("the package manager choice", () => {
	test("renders the default manager, and leaves the reader's choice to the browser", async () => {
		let body = await (await fetchApp("/", { headers: CHOSE_BUN })).text();

		expect(control(body, "npm")).toContain("checked");
		expect(control(body, "bun")).not.toContain("checked");
		expect(body).toContain("ui-code-tabs.package-manager");
	});

	test("renders the default manager on a package page whatever cookie arrives", async () => {
		let body = await (await fetchApp("/pkg/result", { headers: CHOSE_BUN })).text();

		expect(control(body, "npm")).toContain("checked");
		expect(control(body, "bun")).not.toContain("checked");
	});

	test("renders the first manager for a reader who has chosen nothing", async () => {
		let body = await (await fetchApp("/")).text();

		expect(control(body, "npm")).toContain("checked");
		expect(control(body, "bun")).not.toContain("checked");
	});

	test("renders the first manager for a cookie naming something this site does not offer", async () => {
		let headers = { cookie: "ui-code-tabs.package-manager=deno" };
		let body = await (await fetchApp("/", { headers })).text();

		expect(control(body, "npm")).toContain("checked");
	});

	test("renders the first manager for a cookie that will not decode", async () => {
		let response = await fetchApp("/", {
			headers: { cookie: "ui-code-tabs.package-manager=%%broken" },
		});
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(control(body, "npm")).toContain("checked");
	});

	test("syncs only the strips that name the choice", async () => {
		let body = await (await fetchApp("/", { headers: CHOSE_BUN })).text();

		expect(body.match(/data-code-tabs="package-manager"/g)).toHaveLength(1);
	});
});

describe("caching a page the reader has chosen on", () => {
	test("serves the same page whether or not a package-manager cookie arrives", async () => {
		let response = await fetchApp("/pkg/result", { headers: CHOSE_BUN });
		let plain = await fetchApp("/pkg/result");

		expect(response.headers.get("ETag")).toBe(plain.headers.get("ETag"));
	});
});
