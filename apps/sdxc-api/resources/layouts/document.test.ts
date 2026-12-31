/**
 * The order the document loads its stylesheets in, which decides whether the app's typefaces and
 * palette or the theme's defaults reach the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import SOURCE from "./document.tsx?raw";

test("loads the app's tokens after the theme whose defaults they replace", () => {
	let theme = SOURCE.indexOf('import "@sdxc/ui/theme.css"');
	let tokens = SOURCE.indexOf('import "~/resources/css/colors.css"');
	expect(theme).toBeGreaterThan(-1);
	expect(tokens).toBeGreaterThan(theme);
});
