/**
 * The press kit's open-source work, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { OpenSource } from "~/resources/views/press/open-source";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <OpenSource title={ENGLISH.labels.openSource} openSource={ENGLISH.openSource} />,
	spanish: () => <OpenSource title={SPANISH.labels.openSource} openSource={SPANISH.openSource} />,
} satisfies Stories;
