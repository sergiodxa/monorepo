/**
 * A band of Wakaba's landing, the questions people ask, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Questions } from "~/resources/views/wakaba/landing/questions";

export default {
	english: () => wakabaBand(<Questions />),
	spanish: () => wakabaBand(<Questions />, "es-AR"),
} satisfies Stories;
