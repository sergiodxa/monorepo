/**
 * The server bundle's build, run as `bun server-build.ts '<options JSON>'` because only
 * `Bun.build` takes plugins: resolves `node:async_hooks` to the desktop runtime, then
 * rewrites every output chunk's awaits and writes the runtime the server page loads first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { BunPlugin } from "bun";

import { isFailure, wrap } from "@sdxc/result";

import { transformAsyncContext } from "./async-transform.js";
import { ASYNC_CONTEXT_SCRIPT } from "./server-bundle.js";

/** What one server build takes, as the CLI passes it in the first argument. */
export interface ServerBuildOptions {
	entry: string;
	outdir: string;
	/** Rewrites awaits and writes the runtime; off, `AsyncLocalStorage` holds only synchronously. */
	asyncContext: boolean;
	/** Module specifiers resolved to absolute files instead of Bun's browser stand-ins. */
	aliases: Record<string, string>;
}

/** A sibling module of this file, as shipped: `.ts` from source, `.js` once compiled. */
function sibling(name: string): string {
	let extension = import.meta.url.endsWith(".ts") ? ".ts" : ".js";
	return fileURLToPath(new URL(`./${name}${extension}`, import.meta.url));
}

/** The modules `node:async_hooks` and `async_hooks` resolve to in the server bundle. */
export const ASYNC_HOOKS_ALIASES: Record<string, string> = {
	"node:async_hooks": sibling("async-hooks"),
	async_hooks: sibling("async-hooks"),
};

/** Resolves each alias exactly, ahead of Bun's own handling of Node built-ins. */
export function aliasPlugin(aliases: Record<string, string>): BunPlugin {
	let names = Object.keys(aliases).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	return {
		name: "sdxc-desktop-aliases",
		setup(build) {
			if (names.length === 0) return;
			build.onResolve({ filter: new RegExp(`^(${names.join("|")})$`) }, (args) => ({
				path: aliases[args.path] ?? args.path,
			}));
		},
	};
}

/** The JSX settings of a tsconfig chain, nearest file first. */
interface JsxSettings {
	jsx?: string;
	jsxImportSource?: string;
	jsxFactory?: string;
	jsxFragmentFactory?: string;
}

/**
 * The JSX options `bun build` takes from the working folder's `tsconfig.json` (following
 * `extends`) and applies to every file, packages that set none included, so the server
 * bundle builds as `bun build` run there would; production JSX unless `react-jsxdev`.
 */
export async function workingJsx(cwd: string): Promise<NonNullable<Bun.BuildConfig["jsx"]>> {
	let chain: JsxSettings[] = [];
	let file: string | null = join(cwd, "tsconfig.json");
	for (let depth = 0; file !== null && depth < 8; depth += 1) {
		let text = await wrap(() => readFile(file ?? "", "utf8"));
		if (isFailure(text)) break;
		let parsed = wrap(
			() =>
				Bun.JSONC.parse(text.data) as {
					extends?: unknown;
					compilerOptions?: JsxSettings;
				},
		);
		if (isFailure(parsed)) break;
		chain.push(parsed.data.compilerOptions ?? {});
		let parent = parsed.data.extends;
		file =
			typeof parent === "string" && parent.startsWith(".") ? resolve(dirname(file), parent) : null;
	}
	let settings: JsxSettings = Object.assign({}, ...chain.reverse());
	return {
		runtime: settings.jsx === "react" ? "classic" : "automatic",
		development: settings.jsx === "react-jsxdev",
		...(settings.jsxImportSource === undefined ? {} : { importSource: settings.jsxImportSource }),
		...(settings.jsxFactory === undefined ? {} : { factory: settings.jsxFactory }),
		...(settings.jsxFragmentFactory === undefined ? {} : { fragment: settings.jsxFragmentFactory }),
	};
}

/** Builds the server bundle, answering the problem that stops it, or `null` when it is written. */
export async function buildServer(options: ServerBuildOptions): Promise<string | null> {
	let built = await Bun.build({
		entrypoints: [options.entry],
		target: "browser",
		format: "esm",
		splitting: true,
		outdir: options.outdir,
		naming: { entry: "server.[ext]" },
		jsx: await workingJsx(process.cwd()),
		plugins: [aliasPlugin({ ...ASYNC_HOOKS_ALIASES, ...options.aliases })],
		throw: false,
	});
	if (!built.success) return built.logs.map(String).join("\n");
	let runtime = join(options.outdir, ASYNC_CONTEXT_SCRIPT);
	if (!options.asyncContext) {
		await rm(runtime, { force: true });
		return null;
	}
	for (let output of built.outputs) {
		if (!output.path.endsWith(".js")) continue;
		let code = await readFile(output.path, "utf8");
		let rewritten = transformAsyncContext(code, output.path);
		if (isFailure(rewritten)) return rewritten.error.message;
		if (rewritten.data !== null) await writeFile(output.path, rewritten.data);
	}
	let installer = await Bun.build({
		entrypoints: [sibling("async-context-install")],
		target: "browser",
		format: "iife",
		throw: false,
	});
	let script = installer.outputs[0];
	if (!installer.success || script === undefined) return installer.logs.map(String).join("\n");
	await writeFile(runtime, await script.text());
	return null;
}

if (import.meta.main) {
	let options = JSON.parse(process.argv[2] ?? "{}") as ServerBuildOptions;
	let outcome = await wrap(() => buildServer(options));
	let problem = isFailure(outcome) ? outcome.error.message : outcome.data;
	if (problem !== null) {
		process.stderr.write(`${problem}\n`);
		process.exitCode = 1;
	}
}
