/**
 * The documentation site's hub, one of its articles, and its search with and without results.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoDocsPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-docs/lattice/index";

const PAGES = await demoDocsPages(demo, "lattice", [
	"",
	"components/button",
	"search?q=button",
	"search?q=submarine",
]);

export const frames = PAGES.frames;

export default {
	hub: () => PAGES.page(""),
	component: () => PAGES.page("components/button"),
	search: () => PAGES.page("search?q=button"),
	nothingFound: () => PAGES.page("search?q=submarine"),
} satisfies Stories;
