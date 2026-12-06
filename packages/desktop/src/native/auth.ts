/**
 * Asks the user to prove they are at the Mac, with Touch ID, Optic ID or, when allowed,
 * the account password. Each `authenticate()` shows a new prompt, so a success applies
 * to the one action that asked for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Whether biometric authentication can run now, and which sensor the Mac has. */
export interface AuthAvailability {
	available: boolean;
	biometry: "touchID" | "opticID" | "none";
}

/** How `authenticate` may verify the user. */
export interface AuthenticateOptions {
	/**
	 * Lets the user type the account password instead of using biometry.
	 *
	 * @default false
	 */
	allowPassword?: boolean;
}

/** Whether `authenticate()` can use biometry on this Mac right now. */
export async function availability(): Promise<Result<AuthAvailability, NativeError>> {
	return call<AuthAvailability>("auth", "availability");
}

/**
 * Shows the system prompt with `reason` and succeeds once the user is verified. Fails with
 * `cancelled` when the prompt was dismissed, `unavailable-biometry` when no biometry is
 * enrolled or usable, and `failed` when verification did not pass.
 */
export async function authenticate(
	reason: string,
	options: AuthenticateOptions = {},
): Promise<Result<void, NativeError>> {
	return call("auth", "authenticate", { reason, ...options });
}
