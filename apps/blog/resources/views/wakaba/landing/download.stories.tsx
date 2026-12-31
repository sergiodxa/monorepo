/**
 * A band of Wakaba's landing, the last call, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Download } from "~/resources/views/wakaba/landing/download";

export default {
	english: () => wakabaBand(<Download />),
	spanish: () => wakabaBand(<Download />, "es-AR"),
} satisfies Stories;
