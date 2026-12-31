/**
 * Wakaba's privacy policy, as published, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { policy } from "~/app/test/story-support";
import { WakabaPrivacyView } from "~/resources/views/wakaba/privacy";

export default {
	english: () => renderPage(WakabaPrivacyView, { ...policy("wakaba/privacy.md"), locale: "en" }),
	spanish: () =>
		renderPage(WakabaPrivacyView, { ...policy("wakaba/privacy.es-AR.md"), locale: "es-AR" }),
} satisfies Stories;
