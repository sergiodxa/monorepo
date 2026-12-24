/**
 * Builds a theme from the files an app bundles, so an app names a folder and replaces only the
 * templates and styles it wants to change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme, ThemeSettings } from "../contracts.js";

/** The file whose styles come after the package's. */
const STYLESHEET = "theme.css";

/**
 * Reads the text of each `.liquid` file and of `theme.css`. Templates are parsed by the first screen
 * that uses them, so calling this in a module costs a Worker's startup nothing, and keeping the theme
 * it returns keeps the parsed templates.
 *
 * @param modules - Text by path, as an eager `import.meta.glob` answers; only the file's name counts
 * @param settings - Changes that need no file
 * @returns A theme that uses the package's own templates and styles for every file missing
 * @example theme(import.meta.glob<string>("../../wiki/theme/*", { query: "?raw", import: "default", eager: true }))
 */
export function theme(modules: Record<string, string> = {}, settings: ThemeSettings = {}): Theme {
	let templates: Record<string, string> = {};
	let stylesheet = "";
	for (let [path, text] of Object.entries(modules)) {
		let file = path.slice(path.lastIndexOf("/") + 1);
		if (file === STYLESHEET) stylesheet = text;
		else if (file.endsWith(".liquid")) templates[file] = text;
	}
	return { templates, stylesheet, settings };
}
