/**
 * The `sdxc-desktop notarize` handler: submits a disk image, zip or app to Apple's notary
 * service with `notarytool`, waits for the verdict, and staples the ticket so Gatekeeper
 * accepts the app offline. An `.app` is zipped first, as the service takes only archives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

import type { AnyCommandContext, Env, ExecOutput } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import * as s from "@remix-run/data-schema";
import { createCommand, ExecError, exit, success } from "@sdxc/cli";
import { failure, isFailure, wrap } from "@sdxc/result";

import { DESKTOP_COMMANDS } from "./cli-contract.js";

/** The part of `notarytool submit --output-format json` the verdict is read from. */
const SUBMISSION = s.object({
	id: s.string(),
	status: s.string(),
	message: s.optional(s.string()),
});

/** The flags that pick how `notarytool` signs in. */
interface CredentialFlags {
	keychainProfile?: string | undefined;
	appleId?: string | undefined;
	teamId?: string | undefined;
	passwordEnv?: string | undefined;
}

/** The notary service's verdict on one submission. */
interface Submission {
	id: string;
	status: string;
	message?: string | undefined;
}

/**
 * Exits 2 for a missing file or credentials, and 1 when the submission fails or ends in
 * any status but `Accepted`, naming the `notarytool log` command that explains it.
 */
export default createCommand(DESKTOP_COMMANDS.notarize, async (ctx) => {
	let file = resolve(ctx.cwd, ctx.arguments.file);
	if (isFailure(await wrap(() => stat(file)))) return exit(2, `Cannot read ${file}`);
	let credentials = credentialsFrom(ctx.flags, ctx.env);
	if (isFailure(credentials)) return exit(2, credentials.error.message);

	let scratch = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-notarize-")));
	if (isFailure(scratch)) return exit(1, `Cannot make a scratch folder: ${scratch.error.message}`);
	let submitted = await submit(ctx, file, credentials.data, scratch.data);
	await wrap(() => rm(scratch.data, { recursive: true, force: true }));
	if (isFailure(submitted)) return exit(1, submitted.error.message);
	let { id, status } = submitted.data;
	if (status !== "Accepted") {
		return exit(
			1,
			`Notarization of ${file} ended as ${status}${submitted.data.message === undefined ? "" : `: ${submitted.data.message}`}. Run \`xcrun notarytool log ${id}\` with the same credentials for the reasons`,
		);
	}

	let target = stapleTarget(ctx.cwd, ctx.flags.staple, file);
	if (target !== null) {
		let stapled = await ctx.exec(["xcrun", "stapler", "staple", target], { stdio: "stderr" });
		if (isFailure(stapled)) return exit(1, `stapler failed: ${stapled.error.message}`);
	}
	if (ctx.flags.json) {
		ctx.stdout(`${JSON.stringify({ file, id, status, stapled: target })}\n`);
	} else {
		ctx.stderr(
			`Notarized ${file} (${id})${target === null ? "" : `\nStapled the ticket to ${target}`}\n`,
		);
	}
	return success();
});

/**
 * The `notarytool` credential arguments: a keychain profile, or an Apple ID and team
 * with the password read from the environment variable `--password-env` names, so the
 * secret never appears in this command's arguments or shell history.
 */
function credentialsFrom(flags: CredentialFlags, env: Env): Result<string[], Error> {
	if (flags.keychainProfile !== undefined) {
		return success(["--keychain-profile", flags.keychainProfile]);
	}
	let { appleId, teamId, passwordEnv } = flags;
	if (appleId === undefined || teamId === undefined || passwordEnv === undefined) {
		return failure(
			new Error("Pass --keychain-profile, or --apple-id with --team-id and --password-env"),
		);
	}
	let password = env[passwordEnv];
	if (password === undefined || password === "") {
		return failure(new Error(`The environment variable ${passwordEnv} is empty`));
	}
	return success(["--apple-id", appleId, "--team-id", teamId, "--password", password]);
}

/** Submits `file`, zipping an `.app` into `scratch` first, and reads the verdict. */
async function submit(
	ctx: AnyCommandContext,
	file: string,
	credentials: string[],
	scratch: string,
): Promise<Result<Submission, Error>> {
	let upload = file;
	if (file.endsWith(".app")) {
		upload = join(scratch, `${basename(file, ".app")}.zip`);
		let zipped = await ctx.exec(["ditto", "-c", "-k", "--keepParent", file, upload], {
			stdio: "stderr",
		});
		if (isFailure(zipped)) return failure(new Error(`ditto failed: ${zipped.error.message}`));
	}
	let ran = await ctx.exec(
		["xcrun", "notarytool", "submit", upload, "--wait", "--output-format", "json", ...credentials],
		{ stdio: "collect" },
	);
	let parsed = wrap((): unknown => JSON.parse(printed(ran)));
	let checked = isFailure(parsed) ? null : s.parseSafe(SUBMISSION, parsed.data);
	if (checked === null || !checked.success) {
		let reason = isFailure(ran) ? ran.error.message : "it printed no verdict";
		return failure(new Error(`notarytool submit failed: ${reason}`));
	}
	return success(checked.value);
}

/** What a child printed on stdout, also when it exited with an error code. */
function printed(ran: Result<ExecOutput, Error>): string {
	if (!isFailure(ran)) return ran.data.stdout;
	return ran.error instanceof ExecError ? ran.error.stdout : "";
}

/** `--staple`'s path, else the submitted file when it is a disk image or an app. */
function stapleTarget(cwd: string, staple: string | undefined, file: string): string | null {
	if (staple !== undefined) return resolve(cwd, staple);
	return file.endsWith(".dmg") || file.endsWith(".app") ? file : null;
}
