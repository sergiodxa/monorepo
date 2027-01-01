/**
 * Lets browser code import what is not a script, as bundlers do: JSON as its value, any file's
 * text with `?raw`, and a script's address with `?url` or `?worker&url`. Each default import
 * becomes a constant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFileSync, realpathSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { stringLiteral } from "./style-imports.js";

/** Whether this process already answers `?raw`, `?url` and `?worker&url` imports. */
let registered = false;

/**
 * Lets the server import a file's text or a script's address. Bun loads those queries as
 * modules, and a worker script has no default export of its own.
 */
function registerFileImports(): void {
	if (registered || typeof Bun === "undefined") return;
	registered = true;
	Bun.plugin({
		name: "stories-file-imports",
		setup(build) {
			build.onResolve({ filter: /\?(?:raw|url|worker&url|url&worker)$/ }, (args) => {
				let specifier = args.path.replace(/\?.*$/, "");
				let folder = args.importer.startsWith("file:")
					? dirname(fileURLToPath(args.importer))
					: dirname(args.importer);
				let resolved = realpathSync(Bun.resolveSync(specifier, folder));
				return {
					path: `${resolved}${args.path.slice(specifier.length)}`,
					namespace: "stories-file",
				};
			});
			build.onLoad({ filter: /.*/, namespace: "stories-file" }, (args) => {
				let mark = args.path.indexOf("?");
				let file = args.path.slice(0, mark);
				let query = args.path.slice(mark);
				let value = query === "?raw" ? readFileSync(file, "utf8") : file;
				return { contents: `export default ${stringLiteral(value)}`, loader: "js" };
			});
		},
	});
}

registerFileImports();

/** A default import of a JSON file, of a file's text or of a script's address. */
const FILE_IMPORT =
	/\bimport\s+([\w$]+)\s+from\s*(["'])([^"'\n?]+)(?:(?<=\.json)|\?(raw|url|worker&url|url&worker))\2(?:\s*with\s*\{[^}]*\})?/g;

/**
 * Replaces the file imports of compiled JavaScript with constants holding what they stand for.
 *
 * @param code - The module's compiled JavaScript.
 * @param moduleUrl - The module's `file:` URL, which its specifiers resolve from.
 * @param toHref - The address a script's absolute path is served at.
 */
export function inlineFiles(
	code: string,
	moduleUrl: string,
	toHref: (path: string) => string,
): string {
	return code.replace(
		FILE_IMPORT,
		(_match, name: string, _quote, specifier: string, kind?: string) => {
			let path = realpathSync(Bun.resolveSync(specifier, dirname(fileURLToPath(moduleUrl))));
			return `const ${name} = ${valueOf(path, kind, toHref)}`;
		},
	);
}

/** The code of the value an import of the file at `path` holds. */
function valueOf(path: string, kind: string | undefined, toHref: (path: string) => string): string {
	if (kind === undefined) return `JSON.parse(${stringLiteral(readFileSync(path, "utf8"))})`;
	if (kind === "raw") return stringLiteral(readFileSync(path, "utf8"));
	return stringLiteral(toHref(path));
}
