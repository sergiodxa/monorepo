/**
 * A band of Wakaba's landing, the kinds of exercise, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Exercises } from "~/resources/views/wakaba/landing/exercises";

export default {
	english: () => wakabaBand(<Exercises />),
	spanish: () => wakabaBand(<Exercises />, "es-AR"),
} satisfies Stories;
