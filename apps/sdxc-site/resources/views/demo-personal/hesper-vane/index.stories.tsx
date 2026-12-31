/**
 * The personal site, one story for each kind of page: home, library, chapter, essays and commonplace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoPersonalPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-personal/hesper-vane/index";

const PAGES = await demoPersonalPages(demo, "hesper-vane", [
	"",
	"library",
	"library/the-weir-at-hollin/candlemas",
	"essays",
	"commonplace",
	"nowhere",
]);

export default {
	home: () => PAGES.page(""),
	library: () => PAGES.page("library"),
	chapter: () => PAGES.page("library/the-weir-at-hollin/candlemas"),
	essays: () => PAGES.page("essays"),
	commonplace: () => PAGES.page("commonplace"),
	notFound: () => PAGES.page("nowhere"),
} satisfies Stories;
