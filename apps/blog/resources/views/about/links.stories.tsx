/**
 * The about page's links elsewhere, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Links } from "~/resources/views/about/links";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Links title={ENGLISH.labels.links} links={ENGLISH.links} />,
	spanish: () => <Links title={SPANISH.labels.links} links={SPANISH.links} />,
} satisfies Stories;
