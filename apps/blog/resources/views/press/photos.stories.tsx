/**
 * The press kit's photos to download, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Photos } from "~/resources/views/press/photos";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Photos photos={ENGLISH.photos} labels={ENGLISH.labels} />,
	spanish: () => <Photos photos={SPANISH.photos} labels={SPANISH.labels} />,
} satisfies Stories;
