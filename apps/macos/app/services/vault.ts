/**
 * The private note: one secret kept in the macOS keychain behind a Touch ID check (or the
 * account password). A pass lasts a few minutes for every window, and the menu bar icon
 * shows an open lock while the note is on screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GuardOptions } from "@sdxc/desktop/macos/auth";
import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import * as auth from "@sdxc/desktop/macos/auth";
import * as keychain from "@sdxc/desktop/macos/keychain";
import * as menu from "@sdxc/desktop/macos/menu";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";

/** The keychain key the private note is stored under. */
const VAULT_KEY = "private-note";

/** The app's own keychain items, named in `intl`'s language so Keychain Access shows whose they are. */
function vaultItems({ t }: I18n) {
	return keychain.createStorage({ label: t("keychain.privateNote") });
}

/** How long a passed check lasts before Touch ID is asked again. */
export const VAULT_UNLOCK_MS = 5 * 60 * 1000;

/**
 * The check in front of the vault page: Touch ID or the password, good for five minutes. The
 * prompt's reason follows the page's language, and the pass is kept under the `vault` scope,
 * so switching languages keeps the vault open.
 */
export const VAULT_CHECK: Omit<GuardOptions, "onFailure" | "reason"> = {
	scope: "vault",
	password: true,
	maxAge: VAULT_UNLOCK_MS,
};

/** Shows the open lock in the menu bar while the note is on screen. */
export async function showUnlocked(): Promise<void> {
	await menu.updateStatusItem({ symbol: "lock.open" });
}

/** Forgets the passed check, so the next visit asks again, and puts the menu bar icon back. */
export async function lock(): Promise<void> {
	await auth.forget();
	await menu.updateStatusItem({ symbol: "note.text" });
}

/** The private note, empty when none is saved yet or the keychain cannot be read. */
export async function readPrivateNote(intl: I18n): Promise<string> {
	let secret = await vaultItems(intl).get(VAULT_KEY);
	return isSuccess(secret) ? (secret.data ?? "") : "";
}

/** Saves `text` as the private note named in `intl`'s language, or deletes it when `text` is blank. */
export async function savePrivateNote(intl: I18n, text: string): Promise<Result<void, Error>> {
	let items = vaultItems(intl);
	let saved = text.trim() === "" ? await items.delete(VAULT_KEY) : await items.set(VAULT_KEY, text);
	return isFailure(saved) ? failure(saved.error) : success(undefined);
}
