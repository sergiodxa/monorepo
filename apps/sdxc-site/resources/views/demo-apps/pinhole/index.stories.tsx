/**
 * The photo network, one story for each kind of screen: feed, photo, profile, explore, reel and story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/pinhole/index";

const PAGES = await demoAppPages(demo, "pinhole", [
	"",
	"p/kiln-opening",
	"u/juno.arce",
	"explore",
	"reels/throwing-a-moon-jar",
	"stories/mara.quint/1",
]);

export const frames = PAGES.frames;

export default {
	feed: () => PAGES.page(""),
	photo: () => PAGES.page("p/kiln-opening"),
	profile: () => PAGES.page("u/juno.arce"),
	explore: () => PAGES.page("explore"),
	reel: () => PAGES.page("reels/throwing-a-moon-jar"),
	story: () => PAGES.page("stories/mara.quint/1"),
} satisfies Stories;
