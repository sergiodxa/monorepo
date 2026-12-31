/**
 * A band of Malfoid's landing, the three facts to check before installing, in each language it is
 * written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { Details } from "~/resources/views/malfoid/landing/details";

export default {
	english: () => malfoidBand(<Details t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<Details t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
