/**
 * The about page's opening, the portrait and who the author is, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Hero } from "~/resources/views/about/hero";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Hero page={ENGLISH} />,
	spanish: () => <Hero page={SPANISH} />,
} satisfies Stories;
