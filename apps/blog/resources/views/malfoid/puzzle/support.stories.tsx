/**
 * Malfoid Puzzle's support page: its form untouched in each language, refused for every reason it
 * can be, and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { SUPPORT } from "~/app/test/story-support";
import { MalfoidPuzzleSupportView } from "~/resources/views/malfoid/puzzle/support";

export default {
	english: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.idle, locale: "en" }),
	spanish: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.idle, locale: "es-AR" }),
	invalid: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.invalid, locale: "en" }),
	rateLimited: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.rateLimited, locale: "en" }),
	failed: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.failed, locale: "en" }),
	resubmit: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.resubmit, locale: "en" }),
	sent: () => renderPage(MalfoidPuzzleSupportView, { ...SUPPORT.sent, locale: "en" }),
} satisfies Stories;
