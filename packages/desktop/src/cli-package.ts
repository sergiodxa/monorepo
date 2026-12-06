/**
 * The `sdxc-desktop package` handler: wraps a built `.app` in a disk image that opens on
 * the app beside an Applications shortcut and a zip for the notary service and update
 * feeds, or, with `--pkg`, in the signed installer package App Store Connect takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

import { DESKTOP_COMMANDS } from "./cli-contract.js";
import { findIdentity, INSTALLER_KINDS } from "./signing-identity.js";

/** The zip's digest and size, the fields an update feed lists for a download. */
interface Archive {
	path: string;
	sha256: string;
	size: number;
}

/**
 * Writes `<name>-<version>.dmg` and `<name>-<version>.zip`, or `<name>-<version>.pkg`,
 * the version read from the app's `Info.plist`. Exits 2 when the argument is no `.app`
 * folder or `--pkg` finds no installer identity, 1 when a tool fails.
 */
export default createCommand(DESKTOP_COMMANDS.package, async (ctx) => {
	let app = resolve(ctx.cwd, ctx.arguments.app);
	let found = await wrap(() => stat(join(app, "Contents", "Info.plist")));
	if (!app.endsWith(".app") || isFailure(found)) {
		return exit(2, `${app} is not an app bundle with Contents/Info.plist`);
	}
	let name = basename(app, ".app");
	let out = ctx.flags.out === undefined ? dirname(app) : resolve(ctx.cwd, ctx.flags.out);
	let version = await ctx.exec(
		[
			"plutil",
			"-extract",
			"CFBundleShortVersionString",
			"raw",
			"-o",
			"-",
			join(app, "Contents", "Info.plist"),
		],
		{ stdio: "collect" },
	);
	if (isFailure(version)) return exit(2, `Cannot read the version from ${app}`);
	let release = version.data.stdout.trim();
	let base = join(out, `${name}-${release}`);
	let made = await wrap(() => mkdir(out, { recursive: true }));
	if (isFailure(made)) return exit(1, `Cannot write ${out}: ${made.error.message}`);
	if (ctx.flags.pkg) {
		let pkg = await installerPackage(ctx, app, `${base}.pkg`, ctx.flags.installerSign);
		if (pkg !== null) return pkg;
		if (ctx.flags.json) {
			ctx.stdout(`${JSON.stringify({ app, name, version: release, pkg: `${base}.pkg` })}\n`);
		} else {
			ctx.stderr(`Packaged ${base}.pkg\n`);
		}
		return success();
	}

	let dmg = await diskImage(ctx, app, name, `${base}.dmg`);
	if (dmg !== null) return dmg;
	let zip = `${base}.zip`;
	let zipped = await ctx.exec(["ditto", "-c", "-k", "--keepParent", app, zip], {
		stdio: "stderr",
	});
	if (isFailure(zipped)) return exit(1, `ditto failed: ${zipped.error.message}`);
	let archive = await describe(zip);
	if (isFailure(archive)) return exit(1, `Cannot read ${zip}: ${archive.error.message}`);

	if (ctx.flags.json) {
		let report = { app, name, version: release, dmg: `${base}.dmg` };
		ctx.stdout(`${JSON.stringify({ ...report, zip: archive.data })}\n`);
	} else {
		ctx.stderr(`Packaged ${base}.dmg\nPackaged ${zip} (sha256 ${archive.data.sha256})\n`);
	}
	return success();
});

/**
 * Writes a signed installer package that puts the app in `/Applications`, as App Store
 * Connect takes it. Without `identity`, the keychain's installer certificate signs it;
 * a keychain with none exits 2, since an unsigned package is refused on upload.
 */
async function installerPackage(
	ctx: AnyCommandContext,
	app: string,
	output: string,
	identity: string | undefined,
): Promise<ReturnType<typeof exit> | null> {
	let signer = identity ?? (await findIdentity(ctx, INSTALLER_KINDS, "any"))?.name;
	if (signer === undefined) {
		return exit(
			2,
			"The keychain has no installer certificate; pass --installer-sign or add a 3rd Party Mac Developer Installer certificate",
		);
	}
	let built = await ctx.exec(
		["productbuild", "--component", app, "/Applications", "--sign", signer, output],
		{ stdio: "stderr" },
	);
	if (isFailure(built)) return exit(1, `productbuild failed: ${built.error.message}`);
	return null;
}

/**
 * Builds the disk image from a staging folder holding a copy of the app and a link to
 * `/Applications`, so the opened image shows where to drag the app.
 */
async function diskImage(
	ctx: AnyCommandContext,
	app: string,
	name: string,
	output: string,
): Promise<ReturnType<typeof exit> | null> {
	let staging = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-dmg-")));
	if (isFailure(staging)) return exit(1, `Cannot make a staging folder: ${staging.error.message}`);
	let outcome = await stageAndCreate(ctx, app, name, staging.data, output);
	await wrap(() => rm(staging.data, { recursive: true, force: true }));
	return outcome;
}

/** Copies the app into `staging` with `ditto`, keeping its signature, then runs `hdiutil`. */
async function stageAndCreate(
	ctx: AnyCommandContext,
	app: string,
	name: string,
	staging: string,
	output: string,
): Promise<ReturnType<typeof exit> | null> {
	let copied = await ctx.exec(["ditto", app, join(staging, basename(app))], { stdio: "stderr" });
	if (isFailure(copied)) return exit(1, `ditto failed: ${copied.error.message}`);
	let linked = await wrap(() => symlink("/Applications", join(staging, "Applications")));
	if (isFailure(linked)) return exit(1, `Cannot link Applications: ${linked.error.message}`);
	let created = await ctx.exec(
		[
			"hdiutil",
			"create",
			"-volname",
			name,
			"-srcfolder",
			staging,
			"-ov",
			"-format",
			"UDZO",
			output,
		],
		{ stdio: "stderr" },
	);
	if (isFailure(created)) return exit(1, `hdiutil create failed: ${created.error.message}`);
	return null;
}

/** The zip's path, SHA-256 digest in hex and size in bytes. */
async function describe(path: string) {
	return wrap(async (): Promise<Archive> => {
		let bytes = await readFile(path);
		return {
			path,
			sha256: createHash("sha256").update(bytes).digest("hex"),
			size: bytes.byteLength,
		};
	});
}
