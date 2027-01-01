/**
 * Lets browser code load a folder of modules with `import.meta.glob`, which bundlers and Bun
 * resolve and a browser lacks: each call becomes the object of imports it stands for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { globSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { stringLiteral } from "./style-imports.js";

/**
 * A call with a pattern, or a list of them, and the two options an import can carry. Each run of
 * spaces has one place to match, so a long call that ends up unmatched is read in linear time.
 */
const GLOB_CALL =
	/\bimport\.meta\.glob\(\s*("[^"\n]*"|'[^'\n]*'|\[[^\]]*\])\s*(?:,\s*(?:\{\s*((?:(?:import|eager)\s*:\s*(?:"[^"\n]*"|'[^'\n]*'|true|false)\s*(?:,\s*)?)*)\}\s*(?:,\s*)?)?)?\)/g;

/** Imports an address the asset server reads as unknown, so it compiles the file on request. */
const IMPORT = "((href) => import(href))";

/** One quoted text in a list of patterns. */
const QUOTED = /(["'])(.*?)\1/g;

/**
 * Replaces each `import.meta.glob` call of compiled JavaScript that names relative files with an
 * object keyed by path: functions importing each file, or the modules themselves with `eager`.
 * A call with other options, such as `query`, stays as written.
 *
 * @param code - The module's compiled JavaScript.
 * @param moduleUrl - The module's `file:` URL, which its patterns resolve from.
 * @param toHref - The address a script's absolute path is served at, which a function imports, so
 * a file is compiled only when it is asked for.
 */
export function expandGlobs(
	code: string,
	moduleUrl: string,
	toHref: (path: string) => string,
): string {
	let imports: string[] = [];
	let expanded = code.replace(GLOB_CALL, (call, patterns: string, options = "") => {
		let named = [...patterns.matchAll(QUOTED)].map((match) => match[2] ?? "");
		let wanted = named.filter((pattern) => !pattern.startsWith("!"));
		if (wanted.some((pattern) => !/^\.\.?\//.test(pattern))) return call;

		let exported = /import\s*:\s*(["'])(.*?)\1/.exec(options)?.[2];
		let member = exported === undefined || exported === "*" ? "" : `[${stringLiteral(exported)}]`;
		let eager = /eager\s*:\s*true/.test(options);
		let folder = dirname(fileURLToPath(moduleUrl));
		let entries = findFiles(named, folder).map((path) => {
			let specifier = stringLiteral(path);
			if (eager) {
				let name = `__glob_${imports.length}`;
				imports.push(`import * as ${name} from ${specifier};`);
				return `${specifier}: ${name}${member}`;
			}
			let load = `${IMPORT}(${stringLiteral(toHref(realpathSync(resolve(folder, path))))})`;
			return `${specifier}: () => ${member ? `${load}.then((module) => module${member})` : load}`;
		});
		return `({ ${entries.join(", ")} })`;
	});
	return imports.length === 0 ? expanded : `${imports.join(" ")} ${expanded}`;
}

/** The files the patterns match in order of path, written from `folder` as an import writes them. */
function findFiles(patterns: string[], folder: string): string[] {
	let without = patterns.filter((pattern) => pattern.startsWith("!"));
	let find = (list: string[]) => list.flatMap((pattern) => globSync(pattern, { cwd: folder }));
	let left = new Set(find(without.map((pattern) => pattern.slice(1))).map(toSpecifier));
	let found = find(patterns.filter((pattern) => !pattern.startsWith("!"))).map(toSpecifier);
	return [...new Set(found)].filter((path) => !left.has(path)).sort();
}

/** A path as a relative import writes it. */
function toSpecifier(path: string): string {
	let plain = path.replaceAll("\\", "/").replace(/^\.\//, "");
	return plain.startsWith("../") ? plain : `./${plain}`;
}
