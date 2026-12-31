/**
 * A band of Wakaba's landing, tracing kana, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { KanaTracing } from "~/resources/views/wakaba/landing/kana-tracing";

export default {
	english: () => wakabaBand(<KanaTracing />),
	spanish: () => wakabaBand(<KanaTracing />, "es-AR"),
} satisfies Stories;
