/**
 * The personal site, one story for each kind of page: home, kitchen, garden, essay and guestbook.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoPersonalPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-personal/fennel-lane/index";

const PAGES = await demoPersonalPages(demo, "fennel-lane", [
	"",
	"kitchen",
	"garden",
	"study/on-sewing-signatures",
	"porch/guestbook",
	"nowhere",
]);

export default {
	home: () => PAGES.page(""),
	kitchen: () => PAGES.page("kitchen"),
	garden: () => PAGES.page("garden"),
	essay: () => PAGES.page("study/on-sewing-signatures"),
	guestbook: () => PAGES.page("porch/guestbook"),
	notFound: () => PAGES.page("nowhere"),
} satisfies Stories;
