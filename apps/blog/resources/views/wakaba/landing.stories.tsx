/**
 * Wakaba's landing, whole, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { WakabaLandingView } from "~/resources/views/wakaba/landing";

export default {
	english: () => renderPage(WakabaLandingView, { locale: "en" }),
	spanish: () => renderPage(WakabaLandingView, { locale: "es-AR" }),
} satisfies Stories;
