/**
 * Encore's privacy policy, as published, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { policy } from "~/app/test/story-support";
import { EncorePrivacyView } from "~/resources/views/encore/privacy";

export default {
	english: () => renderPage(EncorePrivacyView, { ...policy("encore/privacy.md"), locale: "en" }),
	spanish: () =>
		renderPage(EncorePrivacyView, { ...policy("encore/privacy.es-AR.md"), locale: "es-AR" }),
	japanese: () =>
		renderPage(EncorePrivacyView, { ...policy("encore/privacy.ja.md"), locale: "ja" }),
} satisfies Stories;
