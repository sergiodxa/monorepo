/**
 * Tests for the vault's Touch ID check: a pass reaches the page with the check's options,
 * and a cancelled check comes back home instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { afterEach, expect, test } from "vitest";

import i18n from "~/app/http/middleware/i18n";
import vaultCheck from "~/app/http/middleware/vault-check";
import { VAULT_UNLOCK_MS } from "~/app/services/vault";
import { installNative, restoreNative } from "~/app/test/native";

afterEach(() => restoreNative());

/** A router whose only page sits behind the check. */
function guarded() {
	let router = createRouter({ middleware: [i18n(), vaultCheck()] });
	router.get("/vault", () => new Response("secret"));
	return router;
}

test("asks for Touch ID or the password, good for five minutes, then shows the page", async () => {
	let native = installNative({ "auth.verify": { value: null } });
	let response = await guarded().fetch("http://app.localhost/vault");

	expect(await response.text()).toBe("secret");
	expect(native.calls[0]?.args).toMatchObject({
		reason: "show your private note",
		password: true,
		maxAge: VAULT_UNLOCK_MS,
	});
});

test("words the Touch ID prompt in the request's language", async () => {
	let native = installNative({ "auth.verify": { value: null } });
	await guarded().fetch("http://app.localhost/vault", { headers: { "accept-language": "es" } });

	expect(native.calls[0]?.args).toMatchObject({ reason: "mostrar tu nota privada" });
});

test("sends a cancelled check home", async () => {
	installNative({ "auth.verify": { error: { code: "cancelled", message: "You cancelled." } } });
	let response = await guarded().fetch("http://app.localhost/vault");

	expect([response.status, response.headers.get("Location")]).toEqual([
		303,
		"http://app.localhost/",
	]);
});
