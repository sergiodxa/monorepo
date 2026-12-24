/**
 * Tests for what a page's screen says of the group it belongs to, when nobody has written a page about it
 * and its category's own screen has to stand in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { ArticleScreen } from "../contracts.js";
import type { Page } from "../types.js";

import { fromPages } from "../source/from-pages.js";

import { setup } from "./fixtures/setup.js";

/** A page of a group, whose name is also a category. */
function page(slug: string, group: string | undefined, fields: Partial<Page> = {}): Page {
	return {
		slug,
		title: slug,
		language: "en",
		body: "",
		categories: group === undefined ? [] : [group],
		group,
		aliases: [],
		spoiler: false,
		...fields,
	};
}

const PAGES = [
	page("hit", "Combat"),
	page("-/category/Combat", undefined, { title: "Combat" }),
	page("-/category/Combat", undefined, { title: "Combate", language: "es" }),
	page("sword", "Weapons"),
	page("weapons", undefined, { title: "Weapons" }),
	page("crown", "Endings"),
	page("-/category/Endings", undefined, { title: "The true ending", spoiler: true }),
	page("ghost", "Ghosts", { spoiler: true }),
];

/** What the screen at a path says of the page's group. */
async function groupAt(path: string) {
	let mounted = setup({ source: fromPages(() => PAGES, { language: "en" }) });
	mounted.map();
	await mounted.get(path);
	let { siblings } = mounted.screens[0] as ArticleScreen;
	return { title: siblings?.title, href: siblings?.href };
}

test.each([
	["/wiki/hit", "Combat", "/wiki/-/category/Combat"],
	["/wiki/es/hit", "Combate", "/wiki/es/-/category/Combat"],
	["/wiki/sword", "Weapons", "/wiki/weapons"],
	["/wiki/crown", "Endings", null],
	["/wiki/ghost", "Ghosts", null],
])("titles the group of %s", async (path, title, href) => {
	expect(await groupAt(path)).toEqual({ title, href });
});
