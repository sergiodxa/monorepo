/**
 * The press kit's topics, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Topics } from "~/resources/views/press/topics";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Topics title={ENGLISH.labels.topics} topics={ENGLISH.topics} />,
	spanish: () => <Topics title={SPANISH.labels.topics} topics={SPANISH.topics} />,
} satisfies Stories;
