/**
 * The about page's wide photo, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Feature } from "~/resources/views/about/feature";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Feature photo={ENGLISH.feature} />,
	spanish: () => <Feature photo={SPANISH.feature} />,
} satisfies Stories;
