/**
 * How the server entry becomes `Resources/server/server.js`: a generated entry that installs
 * the Node globals first and then imports the app's, bundled for the browser so Bun swaps
 * Node built-ins (`buffer`, `events`, `stream`…) for its browser polyfills.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fileURLToPath } from "node:url";

/** The module that installs `process`, `Buffer`, `global` and `setImmediate`, as shipped. */
export const NODE_GLOBALS = fileURLToPath(
	new URL(
		import.meta.url.endsWith(".ts") ? "./node-globals.ts" : "./node-globals.js",
		import.meta.url,
	),
);

/**
 * The generated entry's source: the globals first, so every module of the app, its npm
 * dependencies included, evaluates after them.
 */
export function serverEntrySource(entry: string): string {
	return `import ${JSON.stringify(NODE_GLOBALS)};\nimport ${JSON.stringify(entry)};\n`;
}

/** The runtime script the server page loads before the bundle, beside `server.js`. */
export const ASYNC_CONTEXT_SCRIPT = "async-context.js";

/** The script that runs `Bun.build` with the server bundle's plugins, as shipped. */
const SERVER_BUILD = fileURLToPath(
	new URL(
		import.meta.url.endsWith(".ts") ? "./server-build.ts" : "./server-build.js",
		import.meta.url,
	),
);

/** What the server bundle step changes from its defaults. */
export interface ServerBundleOptions {
	/**
	 * Carries `AsyncLocalStorage` stores across every `await` of the bundle.
	 * @default true
	 */
	asyncContext?: boolean;
	/** Module specifiers resolved to absolute files instead of Bun's browser stand-ins. */
	aliases?: Record<string, string>;
}

/**
 * The command that bundles the generated entry at `generated` into `outdir` as
 * `server.js`, split into chunks the server page imports, browser-targeted as `bun build`
 * does, with `node:async_hooks` resolved to the desktop runtime.
 */
export function serverBundleStep(
	generated: string,
	outdir: string,
	options: ServerBundleOptions = {},
): string[] {
	let { asyncContext = true, aliases = {} } = options;
	return ["bun", SERVER_BUILD, JSON.stringify({ entry: generated, outdir, asyncContext, aliases })];
}

/**
 * The server page with the async context runtime as the first script of its head, so it
 * is installed before the host imports `server.js`; without it, the page is unchanged.
 */
export function serverPage(html: string, asyncContext: boolean): string {
	if (!asyncContext) return html;
	return html.replace("<head>", `<head>\n\t\t<script src="${ASYNC_CONTEXT_SCRIPT}"></script>`);
}
