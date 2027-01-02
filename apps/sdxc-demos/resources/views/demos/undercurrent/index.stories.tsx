/**
 * The landing whole, from its own header to its own footer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoLandingPage } from "~/app/test/demo-stories";
import demo from "~/resources/views/demos/undercurrent/index";

const PAGES = await demoLandingPage(demo, "undercurrent");

export const frames = PAGES.frames;

export default {
	page: () => PAGES.page(""),
} satisfies Stories;
