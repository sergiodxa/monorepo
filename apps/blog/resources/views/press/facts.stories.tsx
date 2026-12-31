/**
 * The press kit's quick facts, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { pressKit } from "~/app/test/story-author";
import { Facts } from "~/resources/views/press/facts";

const ENGLISH = pressKit("en");

const SPANISH = pressKit("es-AR");

export default {
	english: () => <Facts title={ENGLISH.labels.facts} facts={ENGLISH.facts} />,
	spanish: () => <Facts title={SPANISH.labels.facts} facts={SPANISH.facts} />,
} satisfies Stories;
