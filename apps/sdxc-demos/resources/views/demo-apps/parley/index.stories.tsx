/**
 * The team chat, one story for each kind of screen: home, channel, thread, direct message and search.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/parley/index";

const PAGES = await demoAppPages(demo, "parley", [
	"",
	"c/general",
	"c/launch-v3?thread=l3",
	"d/mira",
	"search?q=launch",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	channel: () => PAGES.page("c/general"),
	thread: () => PAGES.page("c/launch-v3?thread=l3"),
	directMessage: () => PAGES.page("d/mira"),
	search: () => PAGES.page("search?q=launch"),
} satisfies Stories;
