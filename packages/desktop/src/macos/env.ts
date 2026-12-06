/**
 * The `env` native module: the environment variables the app was launched with, read
 * from Swift because the server bundle's `process.env` holds only what the build defined.
 * Read-only, since the host's environment belongs to every part of the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * The variable `name`, or `null` when it is unset. An app opened from Finder gets
 * launchd's environment, not a shell profile's.
 *
 * @example let home = await env.get("HOME");
 */
export async function get(name: string): Promise<Result<string | null, NativeError>> {
	return call<string | null>("env", "get", { name });
}

/** Every variable the app was launched with. */
export async function all(): Promise<Result<Record<string, string>, NativeError>> {
	return call<Record<string, string>>("env", "all");
}
