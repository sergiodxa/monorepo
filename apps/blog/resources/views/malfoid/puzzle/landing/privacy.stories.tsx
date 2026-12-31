/**
 * A band of Malfoid Puzzle's landing, what stays on the phone, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { Privacy } from "~/resources/views/malfoid/puzzle/landing/privacy";

export default {
	english: () => puzzleBand(<Privacy t={PUZZLE_COPY["en"]} />),
	spanish: () => puzzleBand(<Privacy t={PUZZLE_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
