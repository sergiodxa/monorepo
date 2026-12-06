/**
 * The private note: one secret kept in the macOS keychain, shown only after Touch ID
 * (or the account password) unlocks it. An unlock lasts a few minutes for every window
 * and ends when the app quits, and the menu bar icon shows an open lock meanwhile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { auth, keychain, menu } from "@sdxc/desktop/native";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";

/** The keychain account the private note is stored under, in the app's own service. */
const VAULT_ACCOUNT = "private-note";

/** When the vault was unlocked, in milliseconds, or `null` while it is locked; held in memory so a quit locks it. */
const VAULT_STATE: { unlockedAt: number | null } = { unlockedAt: null };

/** How long an unlock lasts before Touch ID is asked again. */
export const VAULT_UNLOCK_MS = 5 * 60 * 1000;

/** What the vault page needs to know about the Mac: whether it has Touch ID. */
export type Biometry = "touchID" | "opticID" | "none";

/** Whether the vault was unlocked in the last few minutes. */
export function isUnlocked(now = Date.now()): boolean {
	let at = VAULT_STATE.unlockedAt;
	return at !== null && now - at < VAULT_UNLOCK_MS;
}

/** The biometry this Mac offers, `"none"` when it has none or outside the app. */
export async function biometry(): Promise<Biometry> {
	let available = await auth.availability();
	return isSuccess(available) && available.data.available ? available.data.biometry : "none";
}

/**
 * Asks for Touch ID, falling back to the account password, and unlocks the vault. Answers
 * why it failed, such as a cancelled prompt, as the error.
 */
export async function unlock(): Promise<Result<void, Error>> {
	let authenticated = await auth.authenticate("unlock your private note", { allowPassword: true });
	if (isFailure(authenticated)) return failure(authenticated.error);
	VAULT_STATE.unlockedAt = Date.now();
	await menu.setStatusSymbol("lock.open");
	return success(undefined);
}

/** Locks the vault and puts the menu bar icon back. */
export async function lock(): Promise<void> {
	VAULT_STATE.unlockedAt = null;
	await menu.setStatusSymbol("note.text");
}

/** The private note, empty when none is saved yet or the keychain cannot be read. */
export async function readPrivateNote(): Promise<string> {
	let secret = await keychain.get(VAULT_ACCOUNT);
	return isSuccess(secret) ? (secret.data ?? "") : "";
}

/** Saves `text` as the private note, or deletes it when `text` is blank. */
export async function savePrivateNote(text: string): Promise<Result<void, Error>> {
	let saved =
		text.trim() === ""
			? await keychain.remove(VAULT_ACCOUNT)
			: await keychain.set(VAULT_ACCOUNT, text, { label: "Notes private note" });
	return isFailure(saved) ? failure(saved.error) : success(undefined);
}
