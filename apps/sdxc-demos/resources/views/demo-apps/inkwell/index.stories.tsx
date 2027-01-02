/**
 * The publication's CMS, one story for each kind of screen: home, posts, editor, media and settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/inkwell/index";

const PAGES = await demoAppPages(demo, "inkwell", [
	"",
	"posts",
	"posts/on-slow-reading",
	"media",
	"settings/general",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	posts: () => PAGES.page("posts"),
	editor: () => PAGES.page("posts/on-slow-reading"),
	media: () => PAGES.page("media"),
	settings: () => PAGES.page("settings/general"),
} satisfies Stories;
