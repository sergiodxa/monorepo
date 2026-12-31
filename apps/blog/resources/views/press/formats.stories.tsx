/**
 * The press kit's talk formats, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Formats } from "~/resources/views/press/formats";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Formats title={ENGLISH.labels.formats} formats={ENGLISH.formats} />,
	spanish: () => <Formats title={SPANISH.labels.formats} formats={SPANISH.formats} />,
} satisfies Stories;
