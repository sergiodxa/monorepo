/**
 * Encore's landing, whole, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { EncoreLandingView } from "~/resources/views/encore/landing";

export default {
	english: () => renderPage(EncoreLandingView, { locale: "en" }),
	spanish: () => renderPage(EncoreLandingView, { locale: "es-AR" }),
	japanese: () => renderPage(EncoreLandingView, { locale: "ja" }),
} satisfies Stories;
