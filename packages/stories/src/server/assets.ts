/**
 * Browser code and CSS, compiled from source on request. Scripts go through the Remix asset
 * server, so an island hydrates from the same files the app ships; the stylesheets
 * `.config/stories.tsx` imports go through Bun's bundler, which follows `@import` into packages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync, realpathSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import type { AssetServer, ScriptEntry } from "@remix-run/assets";
import type { Result } from "@sdxc/result";
import type { BuildArtifact, BunPlugin } from "bun";

import { createAssetServer } from "@remix-run/assets";
import { failure, success } from "@sdxc/result";

import { inlineFiles } from "./file-imports.js";
import { expandGlobs } from "./glob-imports.js";
import { toError } from "./project.js";
import { linkStyles } from "./style-imports.js";

/** Where compiled scripts are served. */
const ASSETS_PATH = "/assets";

/** The mount every file is under, by its absolute path. */
const FILES_MOUNT = "files";

/** The address a stylesheet at an absolute path is served at. */
function toHref(path: string): string {
	return encodeURI(`${ASSETS_PATH}/${FILES_MOUNT}${path}`);
}

/** What `renderToStream` needs to hydrate one island. */
export interface ClientEntry {
	href: string;
	exportName: string;
	importMap?: ScriptEntry["importMap"];
	preloads?: string[];
}

/**
 * Compiles any file the app can import, wherever its package manager put it, so linked
 * workspace packages work like installed ones.
 */
export class Assets {
	#root: string;
	#server: AssetServer;

	/** @param root - Absolute path of the app's folder. */
	constructor(root: string) {
		this.#root = root;
		this.#server = createAssetServer({
			basePath: ASSETS_PATH,
			rootDir: root,
			mounts: { [FILES_MOUNT]: relative(root, "/") || "." },
			allowFiles: ["/"],
			sourceMaps: "inline",
			scripts: {
				loaders: [
					(url, context, nextLoad) => {
						let result = nextLoad(url, context);
						let { source = "" } = result;
						let code = typeof source === "string" ? source : new TextDecoder().decode(source);
						let linked = linkStyles(inlineFiles(code, url, toHref), url, toHref);
						return { ...result, source: expandGlobs(linked, url, toHref) };
					},
				],
			},
		});
	}

	/** Answers a request under `/assets/`, or `null` when no script is there. */
	fetch(request: Request): Promise<Response | null> {
		return this.#server.fetch(request);
	}

	/** The URL, import map and preloads of the script at `path`. */
	script(path: string): Promise<ScriptEntry> {
		return this.#server.getScriptEntry(path);
	}

	/**
	 * Finds the module behind an island's entry id: a file (`import.meta.url`), a package
	 * specifier (`@scope/name/menu#Menu`) or a URL, which is served as it is.
	 *
	 * @param entryId - What the component was declared with.
	 * @param componentName - Used when the id carries no `#Export`.
	 */
	async clientEntry(entryId: string, componentName: string): Promise<ClientEntry> {
		let hash = entryId.lastIndexOf("#");
		let source = hash === -1 ? entryId : entryId.slice(0, hash);
		let exportName = (hash === -1 ? "" : entryId.slice(hash + 1)) || componentName;
		if (/^(?:\/|https?:)/.test(source)) return { href: source, exportName };

		let path = source.startsWith("file:")
			? fileURLToPath(source)
			: realpathSync(Bun.resolveSync(source, this.#root));
		return { ...(await this.#server.getScriptEntry(path)), exportName };
	}
}

/** Where the bundled stylesheet and the files it names are served. */
export const STYLES_PATH = "/styles.css";

/** Where files a stylesheet names with `url()`, such as fonts, are served. */
export const STYLE_FILES_PATH = "/styles/";

/** The CSS `.config/stories.tsx` imports, with the files that CSS names. */
export interface Styles {
	css: string;
	/** Keyed by file name under {@link STYLE_FILES_PATH}. */
	files: ReadonlyMap<string, Blob>;
}

/**
 * Keeps an address from the site's root, such as `/fonts/inter.woff2`, as the stylesheet wrote it:
 * it names a file of the public folder, which the stories server serves at that same address.
 * Bun reports those `url()` references as `url-token` or as `internal`.
 */
const KEEP_PUBLIC_ADDRESSES: BunPlugin = {
	name: "keep-public-addresses",
	setup(build) {
		build.onResolve({ filter: /^\// }, ({ path, kind }) =>
			kind === "url-token" || kind === "internal" ? { path, external: true } : undefined,
		);
	},
};

/**
 * Bundles the stylesheets the config file imports, in the order it imports them. An app
 * without the file, or whose file imports no CSS, gets an empty stylesheet.
 *
 * @param configPath - Absolute path of `.config/stories.tsx`.
 */
export async function buildStyles(configPath: string | undefined): Promise<Result<Styles, Error>> {
	if (configPath === undefined) return success({ css: "", files: new Map() });
	try {
		let { outputs } = await Bun.build({
			entrypoints: [configPath],
			target: "bun",
			publicPath: STYLE_FILES_PATH,
			plugins: [KEEP_PUBLIC_ADDRESSES],
		});
		let sheet = outputs.find((output) => output.path.endsWith(".css"));
		let files = new Map<string, BuildArtifact>(
			outputs
				.filter((output) => output.kind === "asset" && output !== sheet)
				.map((output) => [basename(output.path), output]),
		);
		return success({ css: (await sheet?.text()) ?? "", files });
	} catch (thrown) {
		let causes = thrown instanceof AggregateError ? thrown.errors.map(String).join("\n") : "";
		return failure(causes ? new Error(causes, { cause: thrown }) : toError(thrown));
	}
}

/**
 * Absolute path of one of this package's own modules, which sits beside its caller as
 * TypeScript in the repository and as JavaScript once published.
 *
 * @param module - Path from `src/`, without an extension.
 */
export function ownModule(module: string): string {
	let path = join(import.meta.dirname, "..", module);
	return ["ts", "tsx", "js"].map((type) => `${path}.${type}`).find(existsSync) ?? `${path}.js`;
}

/**
 * Bundles one of this package's own scripts into a single file, so a story's page can load it
 * without touching the import map the page may declare.
 *
 * @param module - Path from `src/`, without an extension.
 */
export async function buildOwnScript(module: string): Promise<string> {
	let { outputs } = await Bun.build({ entrypoints: [ownModule(module)], target: "browser" });
	return (await outputs[0]?.text()) ?? "";
}
