/**
 * The key the session cookie is signed with. It is made once, on the first launch,
 * and kept in the app's storage, so a session signed before a quit still verifies
 * after the next launch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";

import { Base64Url } from "@sdxc/crypto/encoding";

/** Bytes of randomness in a secret, enough that it cannot be guessed. */
const SECRET_BYTES = 32;

/** The storage key the secret is written under. */
const SECRET_KEY = "session-secret";

/** The stored secret, or a new random one written to `storage` when there is none yet. */
export function sessionSecret(storage: KeyValueStorage): string {
	let stored = storage.getItem(SECRET_KEY);
	if (stored) return stored;
	let secret = Base64Url.encode(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
	storage.setItem(SECRET_KEY, secret);
	return secret;
}
