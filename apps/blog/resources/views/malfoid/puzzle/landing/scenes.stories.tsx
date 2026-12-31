/**
 * A band of Malfoid Puzzle's landing, the scenes the puzzles draw, in each language it is written
 * in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { Scenes } from "~/resources/views/malfoid/puzzle/landing/scenes";

export default {
	english: () => puzzleBand(<Scenes t={PUZZLE_COPY["en"]} />),
	spanish: () => puzzleBand(<Scenes t={PUZZLE_COPY["es-AR"]} />, "es-AR"),
} satisfies Stories;
