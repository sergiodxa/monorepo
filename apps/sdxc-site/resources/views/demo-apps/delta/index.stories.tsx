/**
 * The code host, one story for each kind of screen: dashboard, repository, file, pull, diff, run and person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/delta/index";

const PAGES = await demoAppPages(demo, "delta", [
	"",
	"delta",
	"delta/blob/main/shell.tsx?L=12-18",
	"delta/pull/57",
	"delta/pull/57/files",
	"delta/actions/runs/812",
	"u/mara",
]);

export const frames = PAGES.frames;

export default {
	dashboard: () => PAGES.page(""),
	repository: () => PAGES.page("delta"),
	file: () => PAGES.page("delta/blob/main/shell.tsx?L=12-18"),
	pull: () => PAGES.page("delta/pull/57"),
	diff: () => PAGES.page("delta/pull/57/files"),
	run: () => PAGES.page("delta/actions/runs/812"),
	person: () => PAGES.page("u/mara"),
} satisfies Stories;
