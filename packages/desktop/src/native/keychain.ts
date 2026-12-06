/**
 * Secrets in the macOS login keychain, stored as generic passwords keyed by service and
 * account. The service defaults to the app's bundle identifier, so each app keeps its own
 * items. Failures: `denied` when access was refused or cancelled, `failed` otherwise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Which items a call addresses. */
export interface KeychainOptions {
	/** @default the app's bundle identifier */
	service?: string;
}

/** How `set` stores an item. */
export interface KeychainSetOptions extends KeychainOptions {
	/** The name Keychain Access shows for the item. */
	label?: string;
}

/** The secret stored for `account`, or `null` when there is no such item. */
export async function get(
	account: string,
	options: KeychainOptions = {},
): Promise<Result<string | null, NativeError>> {
	return call<string | null>("keychain", "get", { account, ...options });
}

/** Stores `secret` for `account`, replacing any secret already there. */
export async function set(
	account: string,
	secret: string,
	options: KeychainSetOptions = {},
): Promise<Result<void, NativeError>> {
	return call("keychain", "set", { account, secret, ...options });
}

/** Deletes the item for `account`. Removing an item that does not exist succeeds. */
export async function remove(
	account: string,
	options: KeychainOptions = {},
): Promise<Result<void, NativeError>> {
	return call("keychain", "remove", { account, ...options });
}

/** Every account with an item under the service, sorted. */
export async function accounts(
	options: KeychainOptions = {},
): Promise<Result<string[], NativeError>> {
	return call<string[]>("keychain", "accounts", { ...options });
}
