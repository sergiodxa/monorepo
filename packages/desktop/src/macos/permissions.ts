/**
 * The app's access to protected resources: reads it, asks for it, and opens the System
 * Settings pane where the user changes it. A kind the config's `permissions` leaves out
 * fails with `undeclared` on request, since macOS ends an app that asks without a reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A protected resource; the first nine are declared in the config's `permissions`. */
export type PermissionKind =
	| "camera"
	| "microphone"
	| "location"
	| "contacts"
	| "calendars"
	| "reminders"
	| "photos"
	| "bluetooth"
	| "speechRecognition"
	| "notifications"
	| "screenRecording"
	| "accessibility"
	| "fullDiskAccess";

/**
 * Where the app stands: `restricted` is a limit the user cannot lift (parental controls,
 * a managed Mac). Screen recording, accessibility and Full Disk Access answer only
 * `granted` or `denied`, because macOS reports no more for them.
 */
export type PermissionStatus = "granted" | "denied" | "restricted" | "not-determined";

/** The app's access to `kind` right now, without asking the user. */
export async function status(kind: PermissionKind): Promise<Result<PermissionStatus, NativeError>> {
	return call<PermissionStatus>("permissions", "status", { kind });
}

/**
 * Asks the user for `kind` when undecided and answers the status they leave it in; a
 * decided kind answers at once. Fails with `undeclared` for a kind the config does not
 * declare, and `unsupported` for Full Disk Access, which only System Settings grants.
 */
export async function request(
	kind: PermissionKind,
): Promise<Result<PermissionStatus, NativeError>> {
	return call<PermissionStatus>("permissions", "request", { kind });
}

/** Opens the System Settings pane where the user grants or revokes `kind`. */
export async function openSettings(kind: PermissionKind): Promise<Result<void, NativeError>> {
	return call("permissions", "openSettings", { kind });
}
