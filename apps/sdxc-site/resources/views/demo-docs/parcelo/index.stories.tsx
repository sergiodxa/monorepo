/**
 * The documentation site's hub, one of its articles, and its search with and without results.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoDocsPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-docs/parcelo/index";

const PAGES = await demoDocsPages(demo, "parcelo", [
	"",
	"shipments/create",
	"search?q=shipment",
	"search?q=submarine",
]);

export const frames = PAGES.frames;

export default {
	hub: () => PAGES.page(""),
	endpoint: () => PAGES.page("shipments/create"),
	search: () => PAGES.page("search?q=shipment"),
	nothingFound: () => PAGES.page("search?q=submarine"),
} satisfies Stories;
