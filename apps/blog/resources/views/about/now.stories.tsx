/**
 * The about page's present work, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Now } from "~/resources/views/about/now";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Now title={ENGLISH.labels.now} now={ENGLISH.now} />,
	spanish: () => <Now title={SPANISH.labels.now} now={SPANISH.now} />,
} satisfies Stories;
