/**
 * The music player, one story for each kind of screen: home, album, artist, library and search.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/murmur/index";

const PAGES = await demoAppPages(demo, "murmur", [
	"",
	"album/tidelight",
	"artist/lumen-harbor",
	"library",
	"search?q=night",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	album: () => PAGES.page("album/tidelight"),
	artist: () => PAGES.page("artist/lumen-harbor"),
	library: () => PAGES.page("library"),
	search: () => PAGES.page("search?q=night"),
} satisfies Stories;
