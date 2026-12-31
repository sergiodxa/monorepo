/**
 * The press kit's bios, ready to copy, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Bios } from "~/resources/views/press/bios";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Bios bios={ENGLISH.bios} labels={ENGLISH.labels} />,
	spanish: () => <Bios bios={SPANISH.bios} labels={SPANISH.labels} />,
} satisfies Stories;
