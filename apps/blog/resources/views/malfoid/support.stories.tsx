/**
 * Malfoid's support page: its form untouched in each language, refused for every reason it can
 * be, and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { SUPPORT } from "~/app/test/story-support";
import { MalfoidSupportView } from "~/resources/views/malfoid/support";

export default {
	english: () => renderPage(MalfoidSupportView, { ...SUPPORT.idle, locale: "en" }),
	spanish: () => renderPage(MalfoidSupportView, { ...SUPPORT.idle, locale: "es-AR" }),
	invalid: () => renderPage(MalfoidSupportView, { ...SUPPORT.invalid, locale: "en" }),
	rateLimited: () => renderPage(MalfoidSupportView, { ...SUPPORT.rateLimited, locale: "en" }),
	failed: () => renderPage(MalfoidSupportView, { ...SUPPORT.failed, locale: "en" }),
	resubmit: () => renderPage(MalfoidSupportView, { ...SUPPORT.resubmit, locale: "en" }),
	sent: () => renderPage(MalfoidSupportView, { ...SUPPORT.sent, locale: "en" }),
} satisfies Stories;
