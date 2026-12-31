/**
 * A band of Malfoid Puzzle's landing, the promise over an illustration, in each language it is
 * written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { Hero } from "~/resources/views/malfoid/puzzle/landing/hero";

export default {
	english: () => puzzleBand(<Hero t={PUZZLE_COPY["en"]} />),
	spanish: () => puzzleBand(<Hero t={PUZZLE_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
