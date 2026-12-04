/**
 * The annotation tags learning notes may use in their Markdown: highlighter, circled words,
 * colored underlines, red-ink corrections, margin notes, sticky notes and flashcards. They
 * parse as registered tags, so content without them renders exactly as before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import * as s from "remix/data-schema";

/** The highlighter and pen colors an annotation can take. */
export const ANNOTATION_COLORS = ["yellow", "green", "pink", "blue"] as const;

/** A color attribute, optional so a bare tag takes the default. */
const COLOR = s.object({ color: s.optional(s.enum_(ANNOTATION_COLORS)) });

/**
 * The tag definitions passed to `Markdown.parse`.
 *
 * @example Markdown.parse(source, { tags: ANNOTATION_TAGS })
 */
export const ANNOTATION_TAGS = {
	/** `<mark color="green">text</mark>`: a highlighter stroke over the words. */
	mark: { content: "inline", attributes: COLOR },
	/** `<circle>word</circle>`: a pen circle drawn around a word. */
	circle: { content: "inline", attributes: COLOR },
	/** `<underline color="blue">text</underline>`: a hand-drawn underline. */
	underline: { content: "inline", attributes: COLOR },
	/** `<correction was="wrong">right</correction>`: the old text struck in red, the fix written over it. */
	correction: { content: "inline", attributes: s.object({ was: s.string() }) },
	/** `<margin>note</margin>`: a handwritten note in the page's margin. */
	margin: { content: "inline" },
	/** `<sticky color="pink">…</sticky>`: a sticky note stuck on the page. */
	sticky: { content: "blocks", attributes: COLOR },
	/** `<flashcard front="Question">answer</flashcard>`: a card that turns over to the answer. */
	flashcard: { content: "blocks", attributes: s.object({ front: s.string() }) },
} satisfies NonNullable<Markdown.Options["tags"]>;
