/**
 * Malfoid Puzzle's privacy policy, as published, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { policy } from "~/app/test/story-support";
import { MalfoidPuzzlePrivacyView } from "~/resources/views/malfoid/puzzle/privacy";

export default {
	english: () =>
		renderPage(MalfoidPuzzlePrivacyView, { ...policy("malfoid/puzzle-privacy.md"), locale: "en" }),
	spanish: () =>
		renderPage(MalfoidPuzzlePrivacyView, {
			...policy("malfoid/puzzle-privacy.es-AR.md"),
			locale: "es-AR",
		}),
} satisfies Stories;
