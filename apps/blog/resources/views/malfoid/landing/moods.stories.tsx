/**
 * A band of Malfoid's landing, the sets of the pack, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Moods } from "~/resources/views/malfoid/landing/moods";

export default {
	english: () => malfoidBand(<Moods t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Moods t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
