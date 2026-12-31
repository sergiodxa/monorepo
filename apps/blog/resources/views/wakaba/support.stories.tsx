/**
 * Wakaba's support page: its form untouched in each language, refused for every reason it can be,
 * and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { SUPPORT } from "~/app/test/story-support";
import { WakabaSupportView } from "~/resources/views/wakaba/support";

export default {
	english: () => renderPage(WakabaSupportView, { ...SUPPORT.idle, locale: "en" }),
	spanish: () => renderPage(WakabaSupportView, { ...SUPPORT.idle, locale: "es-AR" }),
	invalid: () => renderPage(WakabaSupportView, { ...SUPPORT.invalid, locale: "en" }),
	rateLimited: () => renderPage(WakabaSupportView, { ...SUPPORT.rateLimited, locale: "en" }),
	failed: () => renderPage(WakabaSupportView, { ...SUPPORT.failed, locale: "en" }),
	resubmit: () => renderPage(WakabaSupportView, { ...SUPPORT.resubmit, locale: "en" }),
	sent: () => renderPage(WakabaSupportView, { ...SUPPORT.sent, locale: "en" }),
} satisfies Stories;
