/**
 * Puts together the styles a wiki sends: the package's, what the settings change, and the theme's own
 * `theme.css` last, so each may override the one before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme, ThemeSettings } from "../contracts.js";

import { DEFAULT_STYLESHEET } from "./default-stylesheet.js";

/** The width of the text for each `width` setting: about 68 and 80 characters a line. */
const MEASURES: Record<NonNullable<ThemeSettings["width"]>, string> = {
	standard: "42rem",
	wide: "50rem",
};

/**
 * @param theme - The theme to read the settings and `theme.css` of
 * @returns CSS for a `<style>` in the document's head, which nothing in it can close early
 */
export function stylesheet(theme: Theme): string {
	let { accent, width } = theme.settings;
	let changes: string[] = [];
	if (accent) changes.push(`--wiki-accent: ${accent};`);
	if (width) changes.push(`--wiki-measure: ${MEASURES[width]};`);
	let settings = changes.length > 0 ? `@layer wiki { :root { ${changes.join(" ")} } }` : "";
	return [DEFAULT_STYLESHEET, settings, theme.stylesheet]
		.filter((part) => part !== "")
		.join("\n")
		.replace(/<\/(?=style)/gi, "<\\/");
}
