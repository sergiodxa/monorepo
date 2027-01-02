/**
 * The documentation site's hub, one of its articles, and its search with and without results.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoDocsPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-docs/driftwood/index";

const PAGES = await demoDocsPages(demo, "driftwood", [
	"",
	"guides/custom-domains",
	"search?q=domain",
	"search?q=submarine",
]);

export const frames = PAGES.frames;

export default {
	hub: () => PAGES.page(""),
	article: () => PAGES.page("guides/custom-domains"),
	search: () => PAGES.page("search?q=domain"),
	nothingFound: () => PAGES.page("search?q=submarine"),
} satisfies Stories;
