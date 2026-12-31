/**
 * A band of Malfoid's landing, the last call, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Download } from "~/resources/views/malfoid/landing/download";

export default {
	english: () => malfoidBand(<Download t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Download t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
