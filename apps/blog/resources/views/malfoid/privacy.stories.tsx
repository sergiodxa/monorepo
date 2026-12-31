/**
 * Malfoid's privacy policy, as published, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { policy } from "~/app/test/story-support";
import { MalfoidPrivacyView } from "~/resources/views/malfoid/privacy";

export default {
	english: () => renderPage(MalfoidPrivacyView, { ...policy("malfoid/privacy.md"), locale: "en" }),
	spanish: () =>
		renderPage(MalfoidPrivacyView, { ...policy("malfoid/privacy.es-AR.md"), locale: "es-AR" }),
} satisfies Stories;
