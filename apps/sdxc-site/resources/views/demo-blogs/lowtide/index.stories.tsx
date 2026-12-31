/**
 * The blog's feed, one of its posts and its about page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoBlogPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-blogs/lowtide/index";

const PAGES = await demoBlogPages(demo, "lowtide", [
	"",
	"articles/cache-keys-are-a-contract",
	"about",
]);

export const frames = PAGES.frames;

export default {
	feed: () => PAGES.page(""),
	post: () => PAGES.page("articles/cache-keys-are-a-contract"),
	about: () => PAGES.page("about"),
} satisfies Stories;
