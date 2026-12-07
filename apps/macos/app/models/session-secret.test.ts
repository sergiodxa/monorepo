/**
 * Tests for the session secret: kept in the keychain, moved there from the storage an
 * earlier build used, and made fresh for the launch when no keychain answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createMemoryStorage } from "@sdxc/desktop";
import { afterEach, expect, test } from "vitest";

import { translate } from "~/app/initializers/i18n";
import { loadSessionSecret } from "~/app/models/session-secret";
import { installNative, restoreNative } from "~/app/test/native";

afterEach(() => restoreNative());

/** The translation the secret's keychain label is named in. */
const ENGLISH = translate("en").intl;

/** A keychain stub over a map, answering the calls the secret makes. */
function installKeychain(items = new Map<string, string>()) {
	let native = installNative({
		"keychain.get": (args) => ({ value: items.get(String(args.account)) ?? null }),
		"keychain.set": (args) => {
			items.set(String(args.account), String(args.secret));
			return { value: null };
		},
	});
	return { native, items };
}

test("makes a secret once and reads the same one back", async () => {
	let { items } = installKeychain();
	let first = await loadSessionSecret(ENGLISH);
	let second = await loadSessionSecret(ENGLISH);

	expect(first).toMatch(/^[\w-]{43}$/);
	expect(second).toBe(first);
	expect(items.get("session-secret")).toBe(first);
});

test("moves a secret an earlier build kept in storage into the keychain", async () => {
	let { items } = installKeychain();
	let legacy = createMemoryStorage();
	legacy.setItem("session-secret", "older-secret");

	expect(await loadSessionSecret(ENGLISH, legacy)).toBe("older-secret");
	expect(items.get("session-secret")).toBe("older-secret");
	expect(legacy.getItem("session-secret")).toBeNull();
});

test("drops the storage copy once the keychain holds the secret", async () => {
	installKeychain(new Map([["session-secret", "kept-secret"]]));
	let legacy = createMemoryStorage();
	legacy.setItem("session-secret", "stale-secret");

	expect(await loadSessionSecret(ENGLISH, legacy)).toBe("kept-secret");
	expect(legacy.getItem("session-secret")).toBeNull();
});

test("answers a fresh secret for the launch when no keychain answers", async () => {
	installNative({ "keychain.get": { error: { code: "unavailable", message: "No host" } } });

	expect(await loadSessionSecret(ENGLISH)).toMatch(/^[\w-]{43}$/);
});

test("names the keychain item in the reader's language", async () => {
	let { native } = installKeychain();
	await loadSessionSecret(translate("es").intl);

	expect(native.calls.find((call) => call.method === "set")?.args).toMatchObject({
		label: "Secreto de sesión de Notas",
	});
});
