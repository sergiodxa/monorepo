/**
 * Long text set for reading in the reader's own size, measure and face. Fiction is set as a
 * book page (indented paragraphs, a small-capitals opening line, section breaks as an
 * asterism); essays and reviews as an article, with space between paragraphs and headings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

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
		let size = SIZES[prefs.size];
		return (
			<div
				data-slot="hesper-vane-prose"
				data-setting={setting}
				mix={[
					raw({
						maxInlineSize: MEASURES[prefs.measure],
						marginInline: "auto",
						fontFamily: prefs.face === "sans" ? SANS : SERIF,
						fontSize: size,
						lineHeight: prefs.face === "sans" ? "1.62" : "1.7",
						hyphens: "auto",
						hangingPunctuation: "first",
						fontVariantNumeric: "oldstyle-nums proportional-nums",
						textWrap: "pretty",
						overflowWrap: "break-word",
					}),
					when("& p", raw({ margin: "0" })),
					when("& em", raw({ fontStyle: "italic" })),
					when(
						"& hr",
						raw({
							border: "0",
							color: "transparent",
							margin: "1.6em 0",
							textAlign: "center",
							blockSize: "auto",
							overflow: "visible",
						}),
					),
					when(
						"& hr::after",
						raw({
							content: "'⁂'",
							color: "var(--hv-accent)",
							fontSize: "1.1em",
							letterSpacing: "0.2em",
						}),
					),
					when(
						"& blockquote",
						raw({
							margin: "1.2em 0",
							paddingInlineStart: "1.25em",
							borderInlineStart: "2px solid var(--hv-rule)",
							fontStyle: "italic",
							color: "var(--hv-ink)",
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
					setting === "book" ? bookSetting() : articleSetting(),
				]}
			>
				<Body name={body} />
			</div>
		);
	};
}

/**
 * Fiction as a printed page: no space between paragraphs, each indented except the first
 * of a section, which opens on small capitals.
 */
function bookSetting() {
	return [
		when("& p + p", raw({ textIndent: "1.5em" })),
		when(
			"& hr + p::first-line, & > p:first-child::first-line",
			raw({ fontVariantCaps: "small-caps", letterSpacing: "0.04em" }),
		),
		when(
			"& > p:first-child::first-letter",
			raw({
				float: "left",
				fontSize: "3.35em",
				lineHeight: "0.82",
				paddingInlineEnd: "0.08em",
				paddingBlockStart: "0.09em",
				color: "var(--hv-accent)",
			}),
		),
		when("& blockquote p + p", raw({ textIndent: "0" })),
		when(
			"& h2",
			raw({
				fontSize: "1.05em",
				fontStyle: "italic",
				textAlign: "center",
				margin: "1.8em 0 0.8em",
			}),
		),
		when(
			"& h3",
			raw({
				fontSize: "0.95em",
				fontVariantCaps: "small-caps",
				letterSpacing: "0.06em",
				margin: "1.6em 0 0.4em",
			}),
		),
		when("& h3 + p, & h2 + p", raw({ textIndent: "0" })),
	];
}

/** Essays, reviews and notes: space between paragraphs, headings set in the body's face. */
function articleSetting() {
	return [
		when("& p + p, & * + p, & p + *", raw({ marginBlockStart: "1.05em" })),
		when("& h2", raw({ fontSize: "1.35em", margin: "1.9em 0 0.2em" })),
		when("& h3", raw({ fontSize: "1.1em", margin: "1.5em 0 0.2em" })),
	];
}
