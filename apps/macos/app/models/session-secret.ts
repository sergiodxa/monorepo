/**
 * The key the session cookie is signed with. It is made once, on the first launch, and
 * kept in the macOS keychain, where page scripts on the app's origin cannot read it, so a
 * session signed before a quit still verifies after the next launch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";
import type { I18n } from "@sdxc/i18n";

import { Base64Url } from "@sdxc/crypto/encoding";
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isFailure } from "@sdxc/result";

/** Bytes of randomness in a secret, enough that it cannot be guessed. */
const SECRET_BYTES = 32;

/** The keychain key, and the storage key earlier builds wrote the secret under. */
const SECRET_KEY = "session-secret";

/** The app's own keychain items, named in `intl`'s language so Keychain Access shows whose they are. */
function secrets({ t }: I18n) {
	return keychain.createStorage({ label: t("keychain.sessionSecret") });
}

/** A new random secret. */
export function createSessionSecret(): string {
	return Base64Url.encode(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
}

/**
 * The secret the keychain holds, written there on first use. A secret an earlier build kept
 * in `legacy` moves into the keychain and leaves `legacy`, so sessions survive the move.
 * Without a keychain (tests, a browser) the answer is a fresh secret for this launch.
 */
export async function loadSessionSecret(intl: I18n, legacy?: KeyValueStorage): Promise<string> {
	let storage = secrets(intl);
	let stored = await storage.get(SECRET_KEY);
	if (isFailure(stored)) return legacy?.getItem(SECRET_KEY) || createSessionSecret();
	if (stored.data) {
		legacy?.removeItem(SECRET_KEY);
		return stored.data;
	}
	let secret = legacy?.getItem(SECRET_KEY) || createSessionSecret();
	let saved = await storage.set(SECRET_KEY, secret);
	if (!isFailure(saved)) legacy?.removeItem(SECRET_KEY);
	return secret;
}
