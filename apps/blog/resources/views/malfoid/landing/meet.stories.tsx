/**
 * A band of Malfoid's landing, a conversation she answers, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { malfoidBand } from "~/app/test/story-bands";
import { LANDING_COPY } from "~/resources/content/malfoid/landing";
import { MeetMalfoid } from "~/resources/views/malfoid/landing/meet";

export default {
	english: () => malfoidBand(<MeetMalfoid t={LANDING_COPY["en"]} />),
	spanish: () => malfoidBand(<MeetMalfoid t={LANDING_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
