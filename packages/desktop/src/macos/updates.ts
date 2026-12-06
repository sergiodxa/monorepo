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
 * The progress `install()` reports as `update` events: `downloading` as bytes arrive
 * (`total` is `null` when the server sends no length), `verifying` while the checksum and
 * signature are checked, `ready` right before the relaunch, `failed` when it stops.
 */
export type UpdateProgress =
	| { state: "downloading"; received: number; total: number | null }
	| { state: "verifying" }
	| { state: "ready" }
	| { state: "failed"; message: string };

/**
 * Reads the feed and reports whether it offers a newer build. Fails with `no-feed`
 * when the app declares no `updateFeed`, and `failed` when the feed cannot be read.
 */
export async function check(): Promise<Result<UpdateCheck, NativeError>> {
	return call<UpdateCheck>("updates", "check");
}

/**
 * Installs the feed's build and relaunches into it, emitting `update` events on the way;
 * on success the app quits right after answering. Fails with `no-feed`, `no-update`,
 * `checksum`, `signature` (unsigned, another app or another team), `denied` or `failed`.
 */
export async function install(): Promise<Result<void, NativeError>> {
	return call("updates", "install");
}
