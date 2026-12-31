/**
 * The press kit's cover, with the photos and the languages, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Cover } from "~/resources/views/press/cover";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Cover kit={ENGLISH} />,
	spanish: () => <Cover kit={SPANISH} />,
} satisfies Stories;
