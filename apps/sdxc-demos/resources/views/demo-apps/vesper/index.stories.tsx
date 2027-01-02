/**
 * The film service, one story for each kind of screen: home, profiles, title, genre and player.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/vesper/index";

const PAGES = await demoAppPages(demo, "vesper", [
	"",
	"profiles",
	"title/tidewater",
	"genre/drama",
	"watch/tidewater/2-3",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	profiles: () => PAGES.page("profiles"),
	title: () => PAGES.page("title/tidewater"),
	genre: () => PAGES.page("genre/drama"),
	player: () => PAGES.page("watch/tidewater/2-3"),
} satisfies Stories;
