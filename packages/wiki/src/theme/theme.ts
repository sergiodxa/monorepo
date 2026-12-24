/**
 * Builds themes. A look is a set of files, templates and one `theme.css`; an app takes a look, changes
 * its settings and replaces only the files it wants to change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme, ThemeSettings } from "../contracts.js";

import { COMMON_STYLESHEET } from "./common-stylesheet.js";

/** The file whose styles come after the look's. */
const STYLESHEET = "theme.css";

/** The width of the text for each `width` setting: about 68 and 80 characters a line. */
const MEASURES: Record<NonNullable<ThemeSettings["width"]>, string> = {
	standard: "42rem",
	wide: "50rem",
};

/**
 * Makes a {@link Theme} of a look. Templates are parsed by the first screen that uses them, so calling
 * it in a module costs a Worker's startup nothing, and keeping what it returns keeps them parsed.
 *
 * @param settings - Changes that need no file
 * @param files - The app's own files: text by path, as an eager `import.meta.glob` answers. Only a
 *   file's name counts, and `theme.css` comes after the look's styles
 */
export type ThemeFactory = (settings?: ThemeSettings, files?: Record<string, string>) => Theme;

/**
 * Defines a look from its files, for a theme shared between wikis. It needs `layout.liquid`,
 * `home.liquid`, `article.liquid` and `not-found.liquid`; `theme.css` styles them. The screens that list
 * pages have templates of the package, which `category`, `index`, `search` and `links.liquid` replace.
 *
 * @param files - Text by path; only a file's name counts
 * @returns What a wiki calls to use it
 * @example export let parchment = defineTheme(import.meta.glob<string>("./parchment/*", { query: "?raw", import: "default", eager: true }));
 */
export function defineTheme(files: Record<string, string>): ThemeFactory {
	let look = byName(files);
	return (settings = {}, changes = {}) => {
		let own = byName(changes);
		let { [STYLESHEET]: _, ...templates } = { ...look, ...own };
		return {
			templates,
			stylesheet: [COMMON_STYLESHEET, look[STYLESHEET], settingsStyles(settings), own[STYLESHEET]]
				.filter(Boolean)
				.join("\n"),
			settings,
		};
	};
}

/** The templates and styles among some files, by name. */
function byName(files: Record<string, string>): Record<string, string> {
	let found: Record<string, string> = {};
	for (let [path, text] of Object.entries(files)) {
		let file = path.slice(path.lastIndexOf("/") + 1);
		if (file === STYLESHEET || file.endsWith(".liquid")) found[file] = text;
	}
	return found;
}

/** What the settings change, in the look's own layer. */
function settingsStyles({ accent, pixelated, width }: ThemeSettings): string {
	let changes: string[] = [];
	if (accent) changes.push(`--wiki-accent: ${accent};`);
	if (width) changes.push(`--wiki-measure: ${MEASURES[width]};`);
	if (pixelated) changes.push("--wiki-image-size: 100%; --wiki-image-rendering: pixelated;");
	return changes.length > 0 ? `@layer wiki { :root { ${changes.join(" ")} } }` : "";
}
