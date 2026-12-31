/**
 * A band of Malfoid's landing, the questions people ask, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Questions } from "~/resources/views/malfoid/landing/questions";

export default {
	english: () => malfoidBand(<Questions t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Questions t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
