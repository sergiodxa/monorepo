/**
 * Self-update from the JSON feed the config's `updateFeed` names: `check()` compares its
 * `version` with the running build, and `install()` downloads the zip, verifies its
 * SHA-256 and code signature, swaps the bundle in place and relaunches the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * What `check()` found. A newer build that needs a later macOS than this Mac runs
 * (the feed's `minimumSystemVersion`) counts as unavailable.
 */
export type UpdateCheck =
	| { available: false }
	| {
			available: true;
			/** The feed's dotted version, newer than `CFBundleShortVersionString`. */
			version: string;
			notes?: string;
			/** Where the zipped `.app` is downloaded from. */
			url: string;
			/** The archive's lowercase hex SHA-256. */
			sha256: string;
	  };

/**
 * Reads the feed and reports whether it offers a newer build. Fails with `no-feed`
 * when the app declares no `updateFeed`, and `failed` when the feed cannot be read.
 */
export async function check(): Promise<Result<UpdateCheck, NativeError>> {
	return call<UpdateCheck>("updates", "check");
}

/**
 * Installs the feed's build and relaunches into it; on success the app quits right after
 * answering. Fails with `no-feed`, `no-update` when nothing newer is offered, `checksum`
 * when the download does not match the feed's `sha256`, `signature` when the new bundle
 * is unsigned, invalid, another app, or signed by another team than the running app's,
 * `denied` when the app's folder is not writable, and `failed` for anything else.
 */
export async function install(): Promise<Result<void, NativeError>> {
	return call("updates", "install");
}
