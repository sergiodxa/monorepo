/**
 * A band of Malfoid's landing, who she is and her line-up of stickers, in each language it is
 * written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Hero } from "~/resources/views/malfoid/landing/hero";

export default {
	english: () => malfoidBand(<Hero t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Hero t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
