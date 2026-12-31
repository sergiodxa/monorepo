/**
 * A band of Malfoid's landing, the data it does not take, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Privacy } from "~/resources/views/malfoid/landing/privacy";

export default {
	english: () => malfoidBand(<Privacy t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Privacy t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
