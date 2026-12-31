/**
 * The press kit's past appearances, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Appearances } from "~/resources/views/press/appearances";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => (
		<Appearances title={ENGLISH.labels.appearances} appearances={ENGLISH.appearances} />
	),
	spanish: () => (
		<Appearances title={SPANISH.labels.appearances} appearances={SPANISH.appearances} />
	),
} satisfies Stories;
