/**
 * The build steps of the `bun` runtime: the server entry compiled with `bun build --compile`
 * into a standalone executable per architecture, joined with `lipo`, placed in
 * `Contents/Helpers`, and signed before the app with the entitlements Bun's JIT needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The module that connects the native channel, as shipped, run before the app's entry. */
export const BUN_ENTRY = fileURLToPath(
	new URL(import.meta.url.endsWith(".ts") ? "./bun-entry.ts" : "./bun-entry.js", import.meta.url),
);

/** The helper's path inside the app: `Contents/Helpers/<name> Server`, which the host starts. */
export function helperPath(app: string, name: string): string {
	return join(app, "Contents", "Helpers", `${name} Server`);
}

/** The generated entry's source: the native channel first, so the app's first `call()` reaches Swift. */
export function bunEntrySource(entry: string): string {
	return `import ${JSON.stringify(BUN_ENTRY)};\nimport ${JSON.stringify(entry)};\n`;
}

/**
 * The `bun build --compile` command that turns the generated entry into a standalone
 * executable for `architecture`, spelled as `swiftc -target` spells it (`arm64`, `x86_64`).
 */
export function bunCompileStep(generated: string, outfile: string, architecture: string): string[] {
	let target = architecture === "x86_64" ? "bun-darwin-x64" : "bun-darwin-arm64";
	return ["bun", "build", generated, "--compile", `--target=${target}`, `--outfile=${outfile}`];
}

/**
 * What the helper is signed with. The hardened runtime blocks writable executable memory,
 * which Bun's JIT compilers need, so `allow-jit` keeps them; a sandboxed app's helper
 * inherits the app's sandbox, which is all `inherit` may be paired with.
 */
export function helperEntitlements(sandbox: boolean): Record<string, true> {
	if (sandbox) {
		return {
			"com.apple.security.app-sandbox": true,
			"com.apple.security.inherit": true,
			"com.apple.security.cs.allow-jit": true,
		};
	}
	return { "com.apple.security.cs.allow-jit": true };
}

/**
 * The `codesign` command for the helper. A real identity adds the secure timestamp and
 * the hardened runtime notarization requires; an ad hoc one signs without either.
 */
export function helperSignStep(identity: string, entitlements: string, helper: string): string[] {
	let adHoc = identity === "-";
	return [
		"codesign",
		"--force",
		...(adHoc ? [] : ["--timestamp", "--options", "runtime"]),
		"--entitlements",
		entitlements,
		"--sign",
		identity,
		helper,
	];
}
