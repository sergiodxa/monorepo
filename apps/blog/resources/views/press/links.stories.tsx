/**
 * The press kit's links elsewhere, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Links } from "~/resources/views/press/links";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Links title={ENGLISH.labels.links} links={ENGLISH.links} />,
	spanish: () => <Links title={SPANISH.labels.links} links={SPANISH.links} />,
} satisfies Stories;
