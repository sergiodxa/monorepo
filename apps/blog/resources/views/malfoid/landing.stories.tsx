/**
 * Malfoid's landing, whole, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { MalfoidLandingView } from "~/resources/views/malfoid/landing";

export default {
	english: () => renderPage(MalfoidLandingView, { locale: "en" }),
	spanish: () => renderPage(MalfoidLandingView, { locale: "es-AR" }),
} satisfies Stories;
