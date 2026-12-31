/**
 * The about page's history, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Story } from "~/resources/views/about/story";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Story page={ENGLISH} />,
	spanish: () => <Story page={SPANISH} />,
} satisfies Stories;
