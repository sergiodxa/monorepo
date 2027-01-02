/**
 * The documentation site's hub, one of its articles, and its search with and without results.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoDocsPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-docs/tempo/index";

const PAGES = await demoDocsPages(demo, "tempo", [
	"",
	"utilities/spacing",
	"search?q=spacing",
	"search?q=submarine",
]);

export const frames = PAGES.frames;

export default {
	hub: () => PAGES.page(""),
	utility: () => PAGES.page("utilities/spacing"),
	search: () => PAGES.page("search?q=spacing"),
	nothingFound: () => PAGES.page("search?q=submarine"),
} satisfies Stories;
