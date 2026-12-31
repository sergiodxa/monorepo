/**
 * A band of Wakaba's landing, the four characters, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Companions } from "~/resources/views/wakaba/landing/companions";

export default {
	english: () => wakabaBand(<Companions />),
	spanish: () => wakabaBand(<Companions />, "es-AR"),
} satisfies Stories;
