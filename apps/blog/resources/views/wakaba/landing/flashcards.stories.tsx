/**
 * A band of Wakaba's landing, the flashcards, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Flashcards } from "~/resources/views/wakaba/landing/flashcards";

export default {
	english: () => wakabaBand(<Flashcards />),
	spanish: () => wakabaBand(<Flashcards />, "es-AR"),
} satisfies Stories;
