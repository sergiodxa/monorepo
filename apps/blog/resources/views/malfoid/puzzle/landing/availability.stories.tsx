/**
 * A band of Malfoid Puzzle's landing, when it reaches the App Store, in each language it is
 * written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { Availability } from "~/resources/views/malfoid/puzzle/landing/availability";

export default {
	english: () => puzzleBand(<Availability t={PUZZLE_COPY["en"]} />),
	spanish: () => puzzleBand(<Availability t={PUZZLE_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
