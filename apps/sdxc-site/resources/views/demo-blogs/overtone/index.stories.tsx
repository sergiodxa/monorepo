/**
 * The blog's feed, one of its posts and its about page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoBlogPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-blogs/overtone/index";

const PAGES = await demoBlogPages(demo, "overtone", [
	"",
	"tutorials/drum-machine-scheduling",
	"about",
]);

export const frames = PAGES.frames;

export default {
	feed: () => PAGES.page(""),
	post: () => PAGES.page("tutorials/drum-machine-scheduling"),
	about: () => PAGES.page("about"),
} satisfies Stories;
