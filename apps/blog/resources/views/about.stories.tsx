/**
 * The about page in each of its languages, with the content the site publishes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { aboutPage } from "~/app/test/story-author";
import { AboutView } from "~/resources/views/about";

export default {
	english: () => renderPage(AboutView, { page: aboutPage("en") }),
	spanish: () => renderPage(AboutView, { page: aboutPage("es-AR") }),
} satisfies Stories;
