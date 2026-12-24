/**
 * Puts together the styles one screen sends: its theme's, and the color of the page being read, which
 * gives every link, mark and heading of that page its own look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme } from "../contracts.js";

import { safeColor } from "./color.js";

/**
 * @param theme - The theme the screen is drawn with
 * @param color - The page's color, which replaces the theme's accent on this screen
 * @returns CSS for a `<style>` in the document's head, which nothing in it can close early
 */
export function stylesheet(theme: Theme, color?: string): string {
	let accent = safeColor(color);
	let page = accent ? `\n:root { --wiki-accent: ${accent}; }` : "";
	return (theme.stylesheet + page).replace(/<\/(?=style)/gi, "<\\/");
}
