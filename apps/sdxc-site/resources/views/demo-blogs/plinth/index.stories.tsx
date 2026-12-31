/**
 * The blog's feed, one of its posts and its about page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoBlogPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-blogs/plinth/index";

const PAGES = await demoBlogPages(demo, "plinth", ["", "articles/tokens-are-an-api", "about"]);

export const frames = PAGES.frames;

export default {
	feed: () => PAGES.page(""),
	post: () => PAGES.page("articles/tokens-are-an-api"),
	about: () => PAGES.page("about"),
} satisfies Stories;
