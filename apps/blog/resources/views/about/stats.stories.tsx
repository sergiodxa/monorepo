/**
 * The about page's figures, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Stats } from "~/resources/views/about/stats";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Stats stats={ENGLISH.stats} />,
	spanish: () => <Stats stats={SPANISH.stats} />,
} satisfies Stories;
