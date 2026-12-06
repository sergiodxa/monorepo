/**
 * The `sdxc-desktop upload` handler: sends a signed installer package to App Store Connect
 * with `xcrun altool`, signed in with an API key or an Apple ID whose password altool
 * reads from the environment or the keychain itself, so no secret reaches any argv.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { stat } from "node:fs/promises";
import { resolve } from "node:path";

import type { Env } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { createCommand, exit, success } from "@sdxc/cli";
import { failure, isFailure, wrap } from "@sdxc/result";

import { DESKTOP_COMMANDS } from "./cli-contract.js";

/** The flags that pick how `altool` signs in. */
interface UploadCredentialFlags {
	apiKey?: string | undefined;
	apiIssuer?: string | undefined;
	appleId?: string | undefined;
	passwordEnv?: string | undefined;
	keychainItem?: string | undefined;
}

/**
 * Exits 2 for a file that is no `.pkg` or missing credentials, and 1 when `altool`
 * rejects the upload, its own report on stderr.
 */
export default createCommand(DESKTOP_COMMANDS.upload, async (ctx) => {
	let file = resolve(ctx.cwd, ctx.arguments.file);
	if (!file.endsWith(".pkg")) return exit(2, `${file} is not an installer package (.pkg)`);
	if (isFailure(await wrap(() => stat(file)))) return exit(2, `Cannot read ${file}`);
	let credentials = uploadCredentials(ctx.flags, ctx.env);
	if (isFailure(credentials)) return exit(2, credentials.error.message);

	let uploaded = await ctx.exec(
		["xcrun", "altool", "--upload-app", "-f", file, "-t", "macos", ...credentials.data],
		{ stdio: "stderr" },
	);
	if (isFailure(uploaded)) return exit(1, `altool --upload-app failed: ${uploaded.error.message}`);
	if (ctx.flags.json) {
		ctx.stdout(`${JSON.stringify({ file, uploaded: true })}\n`);
	} else {
		ctx.stderr(`Uploaded ${file} to App Store Connect\n`);
	}
	return success();
});

/**
 * The `altool` credential arguments: an API key and issuer, or an Apple ID with
 * `@env:<name>` or `@keychain:<item>` as its password, which altool resolves itself.
 * A named environment variable must hold a value, so a typo fails before the upload.
 */
function uploadCredentials(flags: UploadCredentialFlags, env: Env): Result<string[], Error> {
	if (flags.apiKey !== undefined || flags.apiIssuer !== undefined) {
		if (flags.apiKey === undefined || flags.apiIssuer === undefined) {
			return failure(new Error("Pass --api-key with --api-issuer"));
		}
		return success(["--api-key", flags.apiKey, "--api-issuer", flags.apiIssuer]);
	}
	if (flags.appleId === undefined) {
		return failure(
			new Error(
				"Pass --api-key with --api-issuer, or --apple-id with --password-env or --keychain-item",
			),
		);
	}
	if (flags.keychainItem !== undefined) {
		return success(["-u", flags.appleId, "-p", `@keychain:${flags.keychainItem}`]);
	}
	if (flags.passwordEnv === undefined) {
		return failure(new Error("Pass --password-env or --keychain-item with --apple-id"));
	}
	let password = env[flags.passwordEnv];
	if (password === undefined || password === "") {
		return failure(new Error(`The environment variable ${flags.passwordEnv} is empty`));
	}
	return success(["-u", flags.appleId, "-p", `@env:${flags.passwordEnv}`]);
}
