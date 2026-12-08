/**
 * Fiction set as a printed page, as a layer around already-rendered text: paragraphs run
 * without space between them and indent after the first, a chapter opens on a drop cap and a
 * line of small capitals, and a section break is an asterism rather than a rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** How a chapter opens when no `opening` is given: a drop cap on a small-capitals line. */
const DEFAULT_OPENING: BookProse.Opening = "both";

/** The paragraphs that open the text, a section or a scene, which never indent. */
const OPENERS = ["& > p:first-child", "& hr + p", "& :is(h2, h3, h4) + p"];

/**
 * Prop types for {@link BookProse}.
 */
export namespace BookProse {
	/**
	 * How the text's first paragraph opens: a drop cap, a first line in small capitals (which
	 * every section after a break also takes), both, or neither.
	 */
	export type Opening = "both" | "drop-cap" | "small-caps" | "none";

	/**
	 * The custom properties the page reads, set on it through `mix` or `style`; each falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The body's typeface; the surrounding text's by default. */
		"--ui-book-prose-font-family"?: string;
		/** The body's size; the surrounding text's by default. */
		"--ui-book-prose-font-size"?: string;
		/** The body's line height; 1.7 by default. */
		"--ui-book-prose-leading"?: string;
		/** The widest a line runs; 36em by default. */
		"--ui-book-prose-measure"?: string;
		/** How far a following paragraph indents; 1.5em by default. */
		"--ui-book-prose-indent"?: string;
		/** The drop cap's colour. */
		"--ui-book-prose-drop-cap-color"?: string;
		/** The drop cap's typeface; the body's by default. */
		"--ui-book-prose-drop-cap-font-family"?: string;
		/** The drop cap's size, which sets how many lines it sinks; 3.35em by default. */
		"--ui-book-prose-drop-cap-size"?: string;
		/** The section break's mark, as a quoted CSS string; `"⁂"` by default. */
		"--ui-book-prose-break"?: string;
		/** The section break's colour. */
		"--ui-book-prose-break-color"?: string;
		/** A rule's colour beside a quotation. */
		"--ui-book-prose-quote-rule"?: string;
	}

	/** Every native `<div>` attribute, plus how the text opens. */
	export interface Props extends TagProps<"div"> {
		/** @default "both" */
		opening?: Opening;
	}
}

/**
 * Renders a `<div>` that sets the paragraphs, headings, quotations and breaks inside it as a
 * book page, centred on its measure. Text rendered from Markdown sets correctly when it is
 * rendered without styles of its own, since those would win over the page's.
 *
 * @param handle Runtime handle carrying the page's props.
 * @returns The render function producing the page.
 * @example
 * <BookProse>
 * 	<p>The river came up in the night…</p>
 * 	<hr />
 * 	<p>By morning…</p>
 * </BookProse>
 * @example <BookProse opening="small-caps" style={{ "--ui-book-prose-font-size": "1.25rem" }}>…</BookProse>
 */
export function BookProse(handle: Handle<BookProse.Props>) {
	return () => {
		let { mix, opening, ...rest } = handle.props;
		let resolved = opening ?? DEFAULT_OPENING;
		let dropCap = resolved === "both" || resolved === "drop-cap";
		let smallCaps = resolved === "both" || resolved === "small-caps";
		return (
			<div
				data-slot="book-prose"
				data-opening={resolved}
				{...rest}
				mix={mergeMix(
					[
						raw({
							maxInlineSize: "var(--ui-book-prose-measure, 36em)",
							marginInline: "auto",
							fontFamily: "var(--ui-book-prose-font-family, inherit)",
							fontSize: "var(--ui-book-prose-font-size, inherit)",
							lineHeight: "var(--ui-book-prose-leading, 1.7)",
							hyphens: "auto",
							hangingPunctuation: "first",
							fontVariantNumeric: "oldstyle-nums proportional-nums",
							textWrap: "pretty",
							overflowWrap: "break-word",
							"& p": { margin: "0" },
							"& p + p": { textIndent: "var(--ui-book-prose-indent, 1.5em)" },
							[OPENERS.join(", ")]: { textIndent: "0" },
							"& blockquote p + p": { textIndent: "0" },
							"& hr": {
								border: "0",
								margin: "1.6em 0",
								blockSize: "auto",
								overflow: "visible",
								textAlign: "center",
								color: "var(--ui-book-prose-break-color, var(--ui-brand-fg))",
							},
							"& hr::after": {
								content: "var(--ui-book-prose-break, '⁂')",
								fontSize: "1.1em",
								letterSpacing: "0.2em",
							},
							"& blockquote": {
								margin: "1.2em 0",
								paddingInlineStart: "1.25em",
								borderInlineStart:
									"2px solid var(--ui-book-prose-quote-rule, var(--ui-neutral-border))",
								fontStyle: "italic",
							},
							"& :is(h2, h3, h4)": {
								fontFamily: "inherit",
								fontWeight: "400",
								lineHeight: "1.25",
								textWrap: "balance",
							},
							"& h2": {
								fontSize: "1.05em",
								fontStyle: "italic",
								textAlign: "center",
								margin: "1.8em 0 0.8em",
							},
							"& :is(h3, h4)": {
								fontSize: "0.95em",
								fontVariantCaps: "small-caps",
								letterSpacing: "0.06em",
								margin: "1.6em 0 0.4em",
							},
							"& a": {
								color: "inherit",
								textDecorationColor: "var(--ui-brand-fg)",
								textUnderlineOffset: "0.2em",
							},
							...(smallCaps
								? {
										[OPENERS.map((opener) => `${opener}::first-line`).join(", ")]: {
											fontVariantCaps: "small-caps",
											letterSpacing: "0.04em",
										},
									}
								: {}),
							...(dropCap
								? {
										"& > p:first-child::first-letter": {
											float: "inline-start",
											fontFamily: "var(--ui-book-prose-drop-cap-font-family, inherit)",
											fontSize: "var(--ui-book-prose-drop-cap-size, 3.35em)",
											lineHeight: "0.82",
											paddingInlineEnd: "0.08em",
											paddingBlockStart: "0.09em",
											color: "var(--ui-book-prose-drop-cap-color, var(--ui-brand-fg))",
										},
									}
								: {}),
						}),
					],
					mix,
				)}
			/>
		);
	};
}
