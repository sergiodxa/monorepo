/**
 * A band of Wakaba's landing, the promise and three screens, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Hero } from "~/resources/views/wakaba/landing/hero";

export default {
	english: () => wakabaBand(<Hero />),
	spanish: () => wakabaBand(<Hero />, "es-AR"),
} satisfies Stories;
