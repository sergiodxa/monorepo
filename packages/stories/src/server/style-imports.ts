/**
 * Lets browser code import a stylesheet, as bundlers do: `import "x.css"` and `import("x.css")`
 * become a `<link>` to the same file, which the asset server serves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { realpathSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Either form of an import of a `.css` file whose exports nobody reads. */
const STYLE_IMPORT = /\bimport\s*(?:\(\s*(["'])([^"'\n]+\.css)\1\s*\)|(["'])([^"'\n]+\.css)\3)/g;

/** The characters that can end a script or a line where the code is placed. */
const UNSAFE_IN_CODE = /[<>\u2028\u2029]/g;

/**
 * Writes a text as a string of JavaScript that reads the same wherever the code is placed, a page's
 * `<script>` included.
 *
 * @param text - Any text, such as the address of a file with an unusual name.
 */
export function stringLiteral(text: string): string {
	return JSON.stringify(text).replace(
		UNSAFE_IN_CODE,
		(character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
	);
}

/**
 * Replaces the style imports of compiled JavaScript with code that loads them. The dynamic form
 * stays a promise, which resolves once the styles apply and rejects when they cannot load.
 *
 * @param code - The module's compiled JavaScript.
 * @param moduleUrl - The module's `file:` URL, which its specifiers resolve from.
 * @param toHref - The address a stylesheet's absolute path is served at.
 */
export function linkStyles(
	code: string,
	moduleUrl: string,
	toHref: (path: string) => string,
): string {
	return code.replace(STYLE_IMPORT, (_match, _quote, dynamic?: string, _other?, bare?: string) => {
		let specifier = dynamic ?? bare ?? "";
		let path = realpathSync(Bun.resolveSync(specifier, dirname(fileURLToPath(moduleUrl))));
		let link = `Object.assign(document.createElement("link"), { rel: "stylesheet", href: ${stringLiteral(toHref(path))} })`;
		if (dynamic === undefined) return `document.head.append(${link})`;
		return `new Promise((onload, onerror) => document.head.append(Object.assign(${link}, { onload, onerror })))`;
	});
}
