/**
 * A band of Wakaba's landing, the home screen widgets, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Widgets } from "~/resources/views/wakaba/landing/widgets";

export default {
	english: () => wakabaBand(<Widgets />),
	spanish: () => wakabaBand(<Widgets />, "es-AR"),
} satisfies Stories;
