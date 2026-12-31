/**
 * The issue tracker, one story for each kind of screen: issues, board, split, issue, inbox, projects, roadmap and cycle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/cairn/index";

const PAGES = await demoAppPages(demo, "cairn", [
	"",
	"team/web/board",
	"team/web?issue=WEB-124",
	"issue/WEB-118",
	"inbox",
	"projects",
	"roadmap",
	"cycles/web-24",
]);

export const frames = PAGES.frames;

export default {
	issues: () => PAGES.page(""),
	board: () => PAGES.page("team/web/board"),
	split: () => PAGES.page("team/web?issue=WEB-124"),
	issue: () => PAGES.page("issue/WEB-118"),
	inbox: () => PAGES.page("inbox"),
	projects: () => PAGES.page("projects"),
	roadmap: () => PAGES.page("roadmap"),
	cycle: () => PAGES.page("cycles/web-24"),
} satisfies Stories;
