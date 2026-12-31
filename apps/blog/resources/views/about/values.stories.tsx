/**
 * The about page's values, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Values } from "~/resources/views/about/values";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Values title={ENGLISH.labels.values} values={ENGLISH.values} />,
	spanish: () => <Values title={SPANISH.labels.values} values={SPANISH.values} />,
} satisfies Stories;
