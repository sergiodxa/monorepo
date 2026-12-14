/**
 * Strict SemVer 2.0.0 reading, the single gate every other export goes through
 * so one grammar decides what counts as a version. Text arrives from registries,
 * git tags and user agents, so a rejection is a `Result` failure instead of a throw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { SemVer } from "./types.js";

import { InvalidSemVerError } from "./invalid-semver-error.js";
import { LEFT, scan } from "./scan.js";

/**
 * Read a version string into its elements, accepting an optional leading `v` and
 * dropping build metadata, which SemVer 2.0.0 excludes from precedence. Each core element
 * is canonical, so a padded `01.2.3` is rejected rather than silently read as `1.2.3`.
 *
 * @param text - Text to read, e.g. a version served by a registry.
 * @returns The version's elements, or an `InvalidSemVerError` naming the rejected text.
 *
 * @example
 * parse("v1.2.3"); // { status: "success", data: { major: 1, minor: 2, patch: 3, prerelease: [] } }
 * @example
 * parse("1.2"); // { status: "failure", error: InvalidSemVerError }
 */
export function parse(text: string): Result<SemVer, InvalidSemVerError> {
	if (!scan(text, LEFT)) return failure(new InvalidSemVerError(text));

	let start = LEFT.prereleaseStart;

	return success({
		major: LEFT.major,
		minor: LEFT.minor,
		patch: LEFT.patch,
		prerelease: start < 0 ? [] : text.slice(start, LEFT.prereleaseEnd).split("."),
	});
}
