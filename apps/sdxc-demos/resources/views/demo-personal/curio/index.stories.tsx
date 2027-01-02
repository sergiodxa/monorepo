/**
 * The personal site, one story for each kind of page: home, collection, piece and about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoPersonalPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-personal/curio/index";

const PAGES = await demoPersonalPages(demo, "curio", [
	"",
	"records",
	"photographs/harbour-mornings",
	"about",
	"nowhere",
]);

export default {
	home: () => PAGES.page(""),
	collection: () => PAGES.page("records"),
	piece: () => PAGES.page("photographs/harbour-mornings"),
	about: () => PAGES.page("about"),
	notFound: () => PAGES.page("nowhere"),
} satisfies Stories;
