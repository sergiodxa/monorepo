/**
 * Tests for `rollingCookie()` through a real router, reading the `Set-Cookie` a browser would get.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCookie } from "@remix-run/cookie";
import { createRouter } from "@remix-run/fetch-router";
import { expect, test } from "vitest";

import { rollingCookie } from "./index.js";

/** A signed cookie that lives half an hour. */
const VISIT = createCookie("visit", { maxAge: 1800, httpOnly: true, secrets: ["secret"] });

/** The `Cookie` header of a browser holding `value`. */
async function holding(value: string): Promise<string> {
	return (await VISIT.serialize(value)).split(";")[0] ?? "";
}

/** Sends a request with a `Cookie` header to a handler that answers `response`. */
async function send(cookie: string | null, response = new Response("ok")): Promise<Response> {
	let router = createRouter({ middleware: [rollingCookie(VISIT)] });
	router.get("/", () => response);
	return await router.fetch(
		new Request("https://example.com/", { headers: cookie ? { Cookie: cookie } : {} }),
	);
}

test("sends the current value back with a whole maxAge and the cookie's attributes", async () => {
	let [header, ...others] = (await send(await holding("abc"))).headers.getSetCookie();

	expect(others).toEqual([]);
	expect(await VISIT.parse(header?.split(";")[0] ?? "")).toBe("abc");
	expect(header).toContain("Max-Age=1800");
	expect(header).toContain("HttpOnly");
});

test("keeps the status, the body and the other cookies", async () => {
	let response = await send(
		await holding("abc"),
		new Response("made", { status: 201, headers: { "Set-Cookie": "visitor=1" } }),
	);

	expect(response.status).toBe(201);
	expect(await response.text()).toBe("made");
	expect(response.headers.getSetCookie()).toHaveLength(2);
});

test("adds to a response whose headers cannot be changed", async () => {
	let response = await send(await holding("abc"), Response.redirect("https://example.com/next"));

	expect(response.status).toBe(302);
	expect(response.headers.getSetCookie()).toHaveLength(1);
});

test("starts nothing for a request without the cookie", async () => {
	expect((await send(null)).headers.getSetCookie()).toEqual([]);
	expect((await send("other=1")).headers.getSetCookie()).toEqual([]);
});

test("renews no value whose signature is wrong", async () => {
	expect((await send(`${await holding("abc")}x`)).headers.getSetCookie()).toEqual([]);
});

test.each(["visit=; Max-Age=0", "visit=new"])("leaves a handler's %s alone", async (header) => {
	let response = new Response("ok", { headers: { "Set-Cookie": header } });

	expect((await send(await holding("abc"), response)).headers.getSetCookie()).toEqual([header]);
});

test.each([
	["Cache-Control", "public, max-age=60"],
	["Cache-Control", "max-age=60"],
	["Cache-Control", "s-maxage=60"],
	["CDN-Cache-Control", "max-age=60"],
	["Cloudflare-CDN-Cache-Control", "public"],
])("adds nothing to a response shared by %s: %s", async (field, value) => {
	let response = new Response("ok", { headers: { [field]: value } });

	expect((await send(await holding("abc"), response)).headers.getSetCookie()).toEqual([]);
});

test.each(["private, max-age=60", "no-store", "no-cache"])(
	"renews on a response for one person: %s",
	async (value) => {
		let response = new Response("ok", { headers: { "Cache-Control": value } });

		expect((await send(await holding("abc"), response)).headers.getSetCookie()).toHaveLength(1);
	},
);

test("refuses a cookie with no maxAge to renew", () => {
	expect(() => rollingCookie(createCookie("visit"))).toThrow('"visit" needs a positive maxAge');
	expect(() => rollingCookie(createCookie("visit", { maxAge: 0 }))).toThrow();
});
