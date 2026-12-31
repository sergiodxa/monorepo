/**
 * Covers what the page of a story's cast says before any chapter has a speaker, when there is no
 * one to list yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import characters from "~/resources/views/cms/characters.stories";

/** The page's HTML with its comments out, so a sentence split over two values reads whole. */
async function html(page: RemixNode): Promise<string> {
	let markup = await renderToString(page);
	return markup.replaceAll(/<!--.*?-->/gs, "").replaceAll(/\s+/g, " ");
}

test("says where its characters come from, with no table", async () => {
	let page = await html(characters.nobodyYet());

	expect(page).toContain("Each speaker the chapters tag gets a profile here.");
	expect(page).not.toContain('aria-label="Characters"');
});
