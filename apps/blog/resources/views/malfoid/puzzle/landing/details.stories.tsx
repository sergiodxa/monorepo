/**
 * A band of Malfoid Puzzle's landing, how a session feels, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { Details } from "~/resources/views/malfoid/puzzle/landing/details";

export default {
	english: () => puzzleBand(<Details t={PUZZLE_COPY["en"]} />),
	spanish: () => puzzleBand(<Details t={PUZZLE_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
