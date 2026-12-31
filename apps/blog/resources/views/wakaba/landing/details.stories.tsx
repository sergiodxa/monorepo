/**
 * A band of Wakaba's landing, the smaller things, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Details } from "~/resources/views/wakaba/landing/details";

export default {
	english: () => wakabaBand(<Details />),
	spanish: () => wakabaBand(<Details />, "es-AR"),
} satisfies Stories;
