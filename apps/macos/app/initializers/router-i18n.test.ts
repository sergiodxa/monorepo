/**
 * Checks that pages follow the language WebKit sends in `Accept-Language`: Spanish for a
 * Spanish Mac, in the document, its `lang`, a refused submission and a flashed notice, and
 * English for any language the app does not speak.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, expect, test } from "vitest";

import { installNative, restoreNative, testRouter } from "~/app/test/native";

/** The origin the tests address the router with. */
const ORIGIN = "https://desktop.test";

beforeEach(() => {
	installNative({ "auth.forget": { value: null }, "menu.updateStatusItem": { value: null } });
});

afterEach(restoreNative);

/** A request for `path` from a Mac whose preferred languages are `languages`. */
function request(path: string, languages: string, init: RequestInit = {}): Request {
	let headers = new Headers(init.headers);
	headers.set("accept-language", languages);
	return new Request(`${ORIGIN}${path}`, { ...init, headers });
}

test("a Spanish Mac gets the home page in Spanish", async () => {
	let router = await testRouter();
	let html = await (await router.fetch(request("/", "es-ES,es;q=0.9,en;q=0.8"))).text();

	expect(html).toContain('<html lang="es"');
	expect(html).toContain("<title>Notas</title>");
	expect(html).toContain("Todavía no hay notas.");
	expect(html).toContain("Añadir nota");
	expect(html).toContain("0 notas");
	expect(html).not.toContain("No notes yet.");
});

test("a Spanish Mac gets a refused note's reason in Spanish", async () => {
	let router = await testRouter();
	let posted = await router.fetch(
		request("/", "es", {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ body: "   " }),
		}),
	);

	expect(posted.status).toBe(400);
	expect(await posted.text()).toContain(
		"Escribe una nota de hasta 280 caracteres antes de añadirla.",
	);
});

test("a Spanish Mac gets the notice a post flashes in Spanish", async () => {
	let router = await testRouter();
	let locked = await router.fetch(request("/vault/lock", "es", { method: "POST" }));
	let cookie = locked.headers
		.getSetCookie()
		.map((line) => line.split(";")[0])
		.join("; ");
	let html = await (await router.fetch(request("/", "es", { headers: { cookie } }))).text();

	expect(locked.status).toBe(303);
	expect(html).toContain("Bloqueada");
	expect(html).not.toContain("Locked");
});

test("a language the app does not speak falls back to English", async () => {
	let router = await testRouter();
	let html = await (await router.fetch(request("/", "fr-FR,fr;q=0.9"))).text();

	expect(html).toContain('<html lang="en"');
	expect(html).toContain("No notes yet.");
});
