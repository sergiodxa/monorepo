/**
 * Encore's support page: its form untouched in each language, refused for every reason it can be,
 * and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { SUPPORT } from "~/app/test/story-support";
import { EncoreSupportView } from "~/resources/views/encore/support";

export default {
	english: () => renderPage(EncoreSupportView, { ...SUPPORT.idle, locale: "en" }),
	spanish: () => renderPage(EncoreSupportView, { ...SUPPORT.idle, locale: "es-AR" }),
	japanese: () => renderPage(EncoreSupportView, { ...SUPPORT.idle, locale: "ja" }),
	invalid: () => renderPage(EncoreSupportView, { ...SUPPORT.invalid, locale: "en" }),
	rateLimited: () => renderPage(EncoreSupportView, { ...SUPPORT.rateLimited, locale: "en" }),
	failed: () => renderPage(EncoreSupportView, { ...SUPPORT.failed, locale: "en" }),
	resubmit: () => renderPage(EncoreSupportView, { ...SUPPORT.resubmit, locale: "en" }),
	sent: () => renderPage(EncoreSupportView, { ...SUPPORT.sent, locale: "en" }),
} satisfies Stories;
