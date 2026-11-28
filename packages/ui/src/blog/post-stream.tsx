/**
 * A list of posts ruled into sections, such as months or years, whose headings stick to the
 * top of the viewport while their section scrolls past, so a reader deep in a long stream
 * always sees which stretch of time they are in. Entries are divided by hairlines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { flex, flexCol, sticky } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { HeadingScope, resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/**
 * Selects a section among the stream's children, which the entry rules leave alone, by a
 * marker the kit owns, so a caller's own `data-slot` on a section keeps the layout.
 */
const SECTION = "[data-post-stream-section]";

/** The hairline between two entries, built from the stream's rule properties. */
const RULE =
	"var(--ui-post-stream-rule-width, 1px) var(--ui-post-stream-rule-style, solid) var(--ui-post-stream-rule-color, var(--ui-neutral-border))";

/** Selects an entry that draws a hairline above it: one following another, neither featured. */
const RULED = `:not(${SECTION}, [data-featured]) + :not(${SECTION}, [data-featured])`;

/**
 * The column entries sit in: a gap between them, halved by a hairline drawn on the later
 * entry's `::before`, so an entry's own padding and surface stay its own. A featured entry
 * already stands apart on its surface and draws no hairline.
 */
function entryRules() {
	return [
		flex(),
		flexCol(),
		raw({
			gap: "var(--ui-post-stream-gap, 2.5rem)",
			"&:has(> [data-layout='row'])": { gap: "var(--ui-post-stream-gap, 1.5rem)" },
			[`& > :not(${SECTION})`]: { position: "relative" },
			[`& > ${RULED}::before`]: {
				content: '""',
				position: "absolute",
				insetInline: 0,
				insetBlockStart: "calc(var(--ui-post-stream-gap, 2.5rem) / -2)",
				borderBlockStart: RULE,
			},
			[`&:has(> [data-layout='row']) > ${RULED}::before`]: {
				insetBlockStart: "calc(var(--ui-post-stream-gap, 1.5rem) / -2)",
			},
			[`&:has(> ${SECTION})`]: { gap: "var(--ui-post-stream-section-gap, 3rem)" },
		}),
	];
}

/**
 * Prop types for {@link PostStream} and its compound parts.
 */
export namespace PostStream {
	/**
	 * The custom properties the stream and its sections read, set on the stream (or one
	 * section) through `mix` or `style`; each falls back to the default look.
	 */
	export interface CustomProperties {
		/** Space between entries, with the hairline drawn halfway; 2.5rem, or 1.5rem between rows. */
		"--ui-post-stream-gap"?: string;
		/** How far below the viewport's top a section heading sticks. */
		"--ui-post-stream-offset"?: string;
		/** Space between sections. */
		"--ui-post-stream-section-gap"?: string;
		/** Space between a section's heading and its first entry. */
		"--ui-post-stream-entries-padding"?: string;
		/** The hairline's colour. */
		"--ui-post-stream-rule-color"?: string;
		/** The hairline's style, such as `dashed`. */
		"--ui-post-stream-rule-style"?: string;
		/** The hairline's width; `0` drops it. */
		"--ui-post-stream-rule-width"?: string;
		/** A section heading's typeface. */
		"--ui-post-stream-heading-font-family"?: string;
		/** A section heading's size. */
		"--ui-post-stream-heading-font-size"?: string;
		/** A section heading's weight. */
		"--ui-post-stream-heading-font-weight"?: string;
		/** A section heading's letter spacing. */
		"--ui-post-stream-heading-letter-spacing"?: string;
		/** A section heading's text transform; `uppercase` by default. */
		"--ui-post-stream-heading-text-transform"?: string;
		/** A section heading's text colour. */
		"--ui-post-stream-heading-fg"?: string;
		/** A section heading's surface, which entries scroll under. */
		"--ui-post-stream-heading-bg"?: string;
		/** The colour of the rule under a section heading. */
		"--ui-post-stream-heading-border-color"?: string;
	}

	/** Every native `<div>` attribute; children are entries or sections. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<section>` attribute, plus the heading the section is ruled under. */
	export interface SectionProps extends Omit<TagProps<"section">, "id"> {
		/** The section's label, such as "November 2026". */
		heading: RemixNode;
		/** The heading's `id`, for a jump link; the section is named by it either way. */
		id?: string;
		/** The entries filed under the heading. */
		children?: RemixNode;
	}
}

/**
 * Renders the stream as a column. Entries placed directly inside are divided by hairlines;
 * {@link PostStream.Section} children rule them into headed groups instead. Headings stick
 * under `--ui-post-stream-offset`, which a page with a sticky bar sets to its height; the
 * rest of {@link PostStream.CustomProperties} restyle headings and hairlines.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the stream.
 * @example
 * <PostStream>
 * 	<PostStream.Section heading="November 2026" id="2026-11">
 * 		<PostEntry>…</PostEntry>
 * 	</PostStream.Section>
 * </PostStream>
 * @example <PostStream>{posts.map((post) => <PostEntry>…</PostEntry>)}</PostStream>
 */
export function PostStream(handle: Handle<PostStream.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="post-stream" {...rest} mix={mergeMix(entryRules(), mix)} />;
	};
}

/**
 * A headed group of entries. The heading takes the ambient heading level and the entries one
 * level below it, so with `<HeadingScope level={2}>` around the stream, sections read h2 and
 * titles h3. The heading sticks for as long as its section is on screen, on the page's
 * background, so entries scroll under it.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the section.
 * @example
 * <PostStream.Section heading="2025" id="year-2025">
 * 	<PostEntry layout="row">…</PostEntry>
 * </PostStream.Section>
 */
PostStream.Section = function PostStreamSection(handle: Handle<PostStream.SectionProps>) {
	let fallbackId = `post-stream-${handle.id}`;
	return () => {
		let { children, heading, id, mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		let headingId = id ?? fallbackId;
		return (
			<section
				data-slot="post-stream-section"
				{...rest}
				data-post-stream-section=""
				aria-labelledby={headingId}
				mix={mix}
			>
				<Tag
					id={headingId}
					data-slot="post-stream-heading"
					data-heading-level={level}
					mix={[
						m(0),
						sticky(),
						raw({
							insetBlockStart: "var(--ui-post-stream-offset, 0px)",
							zIndex: 1,
							paddingBlock: "0.625rem",
							scrollMarginBlockStart: "var(--ui-post-stream-offset, 0px)",
						}),
						text("xs"),
						raw({
							fontFamily: "var(--ui-post-stream-heading-font-family, inherit)",
							fontSize: "var(--ui-post-stream-heading-font-size, var(--ui-text-xs, 0.75rem))",
							fontWeight: "var(--ui-post-stream-heading-font-weight, 600)",
							letterSpacing:
								"var(--ui-post-stream-heading-letter-spacing, var(--ui-tracking-widest, 0.1em))",
							textTransform: "var(--ui-post-stream-heading-text-transform, uppercase)",
							color: "var(--ui-post-stream-heading-fg, var(--ui-neutral-fg-muted))",
							backgroundColor: "var(--ui-post-stream-heading-bg, var(--ui-bg, Canvas))",
							borderBlockEnd:
								"1px solid var(--ui-post-stream-heading-border-color, var(--ui-neutral-border))",
						}),
					]}
				>
					{heading}
				</Tag>
				<HeadingScope level={Math.min(level + 1, 6) as HeadingLevel}>
					<div
						data-slot="post-stream-entries"
						mix={[
							entryRules(),
							raw({ paddingBlockStart: "var(--ui-post-stream-entries-padding, 1.25rem)" }),
						]}
					>
						{children}
					</div>
				</HeadingScope>
			</section>
		);
	};
};
