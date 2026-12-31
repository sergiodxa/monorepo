/**
 * Malfoid Puzzle's landing, whole, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { MalfoidPuzzleLandingView } from "~/resources/views/malfoid/puzzle/landing";

export default {
	english: () => renderPage(MalfoidPuzzleLandingView, { locale: "en" }),
	spanish: () => renderPage(MalfoidPuzzleLandingView, { locale: "es-AR" }),
} satisfies Stories;
