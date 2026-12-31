/**
 * A band of Malfoid's landing, every sticker, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Gallery } from "~/resources/views/malfoid/landing/gallery";

export default {
	english: () => malfoidBand(<Gallery t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Gallery t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
