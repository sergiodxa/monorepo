/**
 * The assistant, one story for each kind of screen: home, chat, canvas, project and settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/tern/index";

const PAGES = await demoAppPages(demo, "tern", [
	"",
	"c/debounce-search",
	"c/launch-email?canvas=open",
	"projects/harbor-site",
	"settings/personalization",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	chat: () => PAGES.page("c/debounce-search"),
	canvas: () => PAGES.page("c/launch-email?canvas=open"),
	project: () => PAGES.page("projects/harbor-site"),
	settings: () => PAGES.page("settings/personalization"),
} satisfies Stories;
