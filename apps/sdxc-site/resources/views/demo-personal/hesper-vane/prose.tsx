/**
 * Long text set for reading in the reader's own size, measure and face. Fiction is set as the
 * kit's book page (indented paragraphs, a drop cap, section breaks as an asterism); essays and
 * reviews as an article, with space between paragraphs and headings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { BookProse } from "@sdxc/ui/reading";

import type { ReaderPrefs } from "~/resources/views/demo-personal/hesper-vane/theme";

import { Body } from "~/resources/views/demo-personal/hesper-vane/content";
import { MEASURES, SANS, SERIF, SIZES } from "~/resources/views/demo-personal/hesper-vane/theme";

namespace Prose {
	export interface Props {
		/** The path under `content/` without its extension. */
		body: string;
		prefs: ReaderPrefs;
		/**
		 * `book` indents paragraphs and opens on small capitals, for fiction; `article` spaces
		 * paragraphs and sets headings, for essays, reviews and notes.
		 * @default "book"
		 */
		setting?: "book" | "article";
	}
}

/** One body of text, centred on its measure and set the way its kind is read. */
export function Prose(handle: Handle<Prose.Props>) {
	return () => {
		let { body, prefs, setting = "book" } = handle.props;
		let face = prefs.face === "sans" ? SANS : SERIF;
		let leading = prefs.face === "sans" ? "1.62" : "1.7";
		if (setting === "book") {
			return (
				<BookProse
					data-slot="hesper-vane-prose"
					data-setting="book"
					style={{
						"--ui-book-prose-measure": MEASURES[prefs.measure],
						"--ui-book-prose-font-family": face,
						"--ui-book-prose-font-size": SIZES[prefs.size],
						"--ui-book-prose-leading": leading,
					}}
					mix={[
						raw({ color: "var(--hv-ink)" }),
						when("& :where(ul, ol)", raw({ paddingInlineStart: "1.25em" })),
						when("& li + li", raw({ marginBlockStart: "0.35em" })),
						when("& strong", raw({ fontWeight: "600" })),
						when("& a", raw({ textDecorationColor: "var(--hv-accent)" })),
					]}
				>
					<Body name={body} />
				</BookProse>
			);
		}
		return (
			<div
				data-slot="hesper-vane-prose"
				data-setting="article"
				mix={[
					raw({
						maxInlineSize: MEASURES[prefs.measure],
						marginInline: "auto",
						fontFamily: face,
						fontSize: SIZES[prefs.size],
						lineHeight: leading,
						hyphens: "auto",
						hangingPunctuation: "first",
						fontVariantNumeric: "oldstyle-nums proportional-nums",
						textWrap: "pretty",
						overflowWrap: "break-word",
					}),
					when("& p", raw({ margin: "0" })),
					when("& em", raw({ fontStyle: "italic" })),
					when(
						"& blockquote",
						raw({
							margin: "1.2em 0",
							paddingInlineStart: "1.25em",
							borderInlineStart: "2px solid var(--hv-rule)",
							fontStyle: "italic",
						}),
					),
					when(
						"& :where(h2, h3)",
						raw({ fontWeight: "400", lineHeight: "1.25", textWrap: "balance" }),
					),
					when(
						"& a",
						raw({
							color: "inherit",
							textDecorationColor: "var(--hv-accent)",
							textUnderlineOffset: "0.2em",
						}),
					),
					when("& :where(ul, ol)", raw({ paddingInlineStart: "1.25em" })),
					when("& li + li", raw({ marginBlockStart: "0.35em" })),
					when("& strong", raw({ fontWeight: "600" })),
					when("& p + p, & * + p, & p + *", raw({ marginBlockStart: "1.05em" })),
					when("& h2", raw({ fontSize: "1.35em", margin: "1.9em 0 0.2em" })),
					when("& h3", raw({ fontSize: "1.1em", margin: "1.5em 0 0.2em" })),
				]}
			>
				<Body name={body} />
			</div>
		);
	};
}
