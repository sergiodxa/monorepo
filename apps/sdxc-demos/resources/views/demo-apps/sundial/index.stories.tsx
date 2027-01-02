/**
 * The calendar, one story for each kind of screen: week, day, month, year, agenda and find.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/sundial/index";

const PAGES = await demoAppPages(demo, "sundial", [
	"",
	"day",
	"month",
	"year",
	"agenda",
	"find?with=priya,aiko&length=60",
]);

export const frames = PAGES.frames;

export default {
	week: () => PAGES.page(""),
	day: () => PAGES.page("day"),
	month: () => PAGES.page("month"),
	year: () => PAGES.page("year"),
	agenda: () => PAGES.page("agenda"),
	find: () => PAGES.page("find?with=priya,aiko&length=60"),
} satisfies Stories;
