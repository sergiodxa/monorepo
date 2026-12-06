/**
 * The `sdxc-desktop build` handler: bundles the server entry into `Resources/server`,
 * the browser entries, stylesheets and public folder into `Resources/assets`, writes
 * `Info.plist`, and compiles the Swift host into `Contents/MacOS`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { AnyCommandContext } from "@sdxc/cli";

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

import { DESKTOP_COMMANDS } from "./cli-contract.js";
import { infoPlist } from "./info-plist.js";

/** The Swift host and the server page, shipped beside `dist/` in `templates/`. */
const HOST_DIR = fileURLToPath(new URL("../templates/host/", import.meta.url));

/** The oldest macOS the host's AppKit and WebKit calls run on. */
const MINIMUM_SYSTEM_VERSION = "14.0";

/** A name macOS accepts as both a bundle and an executable name. */
const APP_NAME = /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/;

/** `bun build` flags every browser bundle shares: ES modules split into chunks. */
const BROWSER_BUNDLE = ["--target=browser", "--format=esm", "--splitting"];

/** The paths one build writes. */
interface Layout {
	app: string;
	resources: string;
	server: string;
	assets: string;
	executable: string;
}

/**
 * Builds the app in order and stops at the first failing step: a missing input
 * exits 2 before anything is written, a failing bundler or compiler exits 1.
 */
export default createCommand(DESKTOP_COMMANDS.build, async (ctx) => {
	let { flags } = ctx;
	if (!APP_NAME.test(flags.name)) {
		return exit(
			2,
			`--name ${JSON.stringify(flags.name)} must start with a letter or digit and use only letters, digits, spaces, dots, dashes and underscores`,
		);
	}
	let server = resolve(ctx.cwd, ctx.arguments.server);
	let clients = flags.client.map((file) => resolve(ctx.cwd, file));
	let stylesheets = flags.stylesheet.map((file) => resolve(ctx.cwd, file));
	let publicDir = flags.public === undefined ? undefined : resolve(ctx.cwd, flags.public);
	for (let input of [server, ...clients, ...stylesheets]) {
		if (!(await isFile(input))) return exit(2, `Cannot read ${input}`);
	}
	if (publicDir !== undefined && !(await isDirectory(publicDir))) {
		return exit(2, `Cannot read the folder ${publicDir}`);
	}

	let identifier = flags.identifier ?? `dev.sdxc.desktop.${slug(flags.name)}`;
	let layout = layoutFor(resolve(ctx.cwd, flags.out), flags.name);

	let prepared = await wrap(async () => {
		await rm(layout.app, { recursive: true, force: true });
		await mkdir(layout.server, { recursive: true });
		await mkdir(layout.assets, { recursive: true });
		await mkdir(join(layout.app, "Contents", "MacOS"), { recursive: true });
	});
	if (isFailure(prepared)) return exit(1, `Cannot write ${layout.app}: ${prepared.error.message}`);

	let steps: (readonly string[])[] = [
		[
			"bun",
			"build",
			server,
			...BROWSER_BUNDLE,
			`--outdir=${layout.server}`,
			"--entry-naming=server.[ext]",
		],
	];
	if (clients.length > 0) {
		steps.push(["bun", "build", ...clients, ...BROWSER_BUNDLE, `--outdir=${layout.assets}`]);
	}
	if (stylesheets.length > 0) {
		steps.push(["bun", "build", ...stylesheets, `--outdir=${layout.assets}`]);
	}
	for (let step of steps) {
		let ran = await run(ctx, step);
		if (ran !== null) return ran;
	}

	let written = await wrap(async () => {
		if (publicDir !== undefined) await cp(publicDir, layout.assets, { recursive: true });
		await writeFile(
			join(layout.server, "index.html"),
			await readFile(join(HOST_DIR, "index.html")),
		);
		await writeFile(
			join(layout.app, "Contents", "Info.plist"),
			infoPlist({
				name: flags.name,
				executable: flags.name,
				identifier,
				version: flags.version,
				minimumSystemVersion: MINIMUM_SYSTEM_VERSION,
			}),
		);
	});
	if (isFailure(written)) return exit(1, `Cannot write ${layout.app}: ${written.error.message}`);

	let sdk = await ctx.exec(["xcrun", "--sdk", "macosx", "--show-sdk-path"], { stdio: "collect" });
	if (isFailure(sdk)) return exit(1, `Cannot find the macOS SDK: ${sdk.error.message}`);
	let compiled = await run(ctx, [
		"swiftc",
		"-target",
		`${architecture()}-apple-macosx${MINIMUM_SYSTEM_VERSION}`,
		"-sdk",
		sdk.data.stdout.trim(),
		"-O",
		"-whole-module-optimization",
		"-framework",
		"Cocoa",
		"-framework",
		"WebKit",
		"-o",
		layout.executable,
		join(HOST_DIR, "main.swift"),
	]);
	if (compiled !== null) return compiled;

	if (flags.json) {
		ctx.stdout(
			`${JSON.stringify({ app: layout.app, executable: layout.executable, name: flags.name, identifier })}\n`,
		);
	} else {
		ctx.stderr(`Built ${layout.app}\n`);
	}
	return success();
});

/** Runs one step with its output on stderr, answering the exit to return when it fails. */
async function run(ctx: AnyCommandContext, command: readonly string[]) {
	let ran = await ctx.exec(command, { stdio: "stderr" });
	if (isFailure(ran))
		return exit(1, `${command.slice(0, 2).join(" ")} failed: ${ran.error.message}`);
	return null;
}

/** Where everything in `<out>/<name>.app` goes. */
function layoutFor(out: string, name: string): Layout {
	let app = join(out, `${name}.app`);
	let resources = join(app, "Contents", "Resources");
	return {
		app,
		resources,
		server: join(resources, "server"),
		assets: join(resources, "assets"),
		executable: join(app, "Contents", "MacOS", name),
	};
}

/** The machine's architecture as `swiftc -target` spells it. */
function architecture(): string {
	return process.arch === "x64" ? "x86_64" : "arm64";
}

/** `name` lowercased with runs of anything else turned into one dash, for the identifier. */
function slug(name: string): string {
	return name
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/^-|-$/g, "");
}

async function isFile(path: string): Promise<boolean> {
	let found = await wrap(() => stat(path));
	return !isFailure(found) && found.data.isFile();
}

async function isDirectory(path: string): Promise<boolean> {
	let found = await wrap(() => stat(path));
	return !isFailure(found) && found.data.isDirectory();
}
