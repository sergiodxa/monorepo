/**
 * The jar the bridge keeps for the window: which cookies a request carries, when a
 * cookie ends, and which ones are still there after a quit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createCookieJar } from "./cookie-jar.js";
import { createMemoryStorage } from "./storage.js";

/** A page of the app, as the router sees it. */
const HOME = new URL("https://local/");

test("a cookie set by one response is sent with the next request", () => {
	let jar = createCookieJar();
	jar.store(HOME, ["theme=dark; Path=/", "session=abc; Path=/; HttpOnly"]);

	expect(jar.header(new URL("https://local/about"))).toBe("theme=dark; session=abc");
});

test("both of two Set-Cookie headers are kept", () => {
	let jar = createCookieJar();
	jar.store(HOME, ["a=1; Path=/", "b=2; Path=/"]);

	expect(jar.header(HOME)).toBe("a=1; b=2");
});

test("a cookie is only sent under its path, longest path first", () => {
	let jar = createCookieJar();
	jar.store(HOME, ["id=root; Path=/", "id=admin; Path=/admin"]);

	expect(jar.header(new URL("https://local/admin/users"))).toBe("id=admin; id=root");
	expect(jar.header(new URL("https://local/administer"))).toBe("id=root");
});

test("Max-Age 0 deletes a cookie, and an expired one is not sent", () => {
	let time = 1_000_000;
	let jar = createCookieJar(createMemoryStorage(), () => time);
	jar.store(HOME, ["gone=1; Path=/", "short=1; Path=/; Max-Age=10"]);
	jar.store(HOME, ["gone=; Path=/; Max-Age=0"]);

	expect(jar.header(HOME)).toBe("short=1");

	time += 11_000;
	expect(jar.header(HOME)).toBeNull();
});

test("cookies with an expiry outlive the jar; session cookies do not", () => {
	let storage = createMemoryStorage();
	createCookieJar(storage).store(HOME, ["kept=1; Path=/; Max-Age=3600", "session=1; Path=/"]);

	expect(createCookieJar(storage).header(HOME)).toBe("kept=1");
});

test("a stored value from another version starts the jar empty", () => {
	let storage = createMemoryStorage();
	storage.setItem("cookies", "{not json");

	expect(createCookieJar(storage).header(HOME)).toBeNull();
});
