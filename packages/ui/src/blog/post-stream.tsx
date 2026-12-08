/**
 * A list of posts ruled into sections, such as months or years, whose headings stick to the
 * top of the viewport while their section scrolls past, so a reader deep in a long stream
 * always sees which stretch of time they are in. Entries are divided by hairlines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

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
const SECTION = "[data-post-stream-part='section']";

/** Selects a section heading, which the entry rules leave alone, by the kit's own marker. */
const HEADING = "[data-post-stream-part='heading']";

/** Selects the heading scope a section sets its entries in, one level below its heading. */
const SCOPE = "[data-post-stream-part='scope']";

/** Selects a section's parts: the children of its heading scope, laid out as its own. */
const IN_SECTION = `& > ${SCOPE} >`;

/** Selects a section whose entries include a dense `row` entry, which sets them closer. */
const ROWS = `&:has(${IN_SECTION} [data-layout='row'])`;

/** The hairline between two entries, built from the stream's rule properties. */
const RULE =
	"var(--ui-post-stream-rule-width, 1px) var(--ui-post-stream-rule-style, solid) var(--ui-post-stream-rule-color, var(--ui-neutral-border))";

/** Selects an entry: any part of a stream or section but a section or its heading. */
const ENTRY = `:not(${SECTION}, ${HEADING})`;

/** Selects an entry that draws a hairline above it: one following another, neither featured. */
const RULED = `${ENTRY}:not([data-featured]) + ${ENTRY}:not([data-featured])`;

/** The hairline drawn on a later entry's `::before`, halfway into the space above it. */
function hairline(gap: string) {
	return {
		content: '""',
		position: "absolute",
		insetInline: 0,
		insetBlockStart: `calc(${gap} / -2)`,
		borderBlockStart: RULE,
	};
}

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
			[`& > ${ENTRY}`]: { position: "relative" },
			[`& > ${RULED}::before`]: hairline("var(--ui-post-stream-gap, 2.5rem)"),
			[`&:has(> [data-layout='row']) > ${RULED}::before`]: hairline(
				"var(--ui-post-stream-gap, 1.5rem)",
			),
			[`&:has(> ${SECTION})`]: { gap: "var(--ui-post-stream-section-gap, 3rem)" },
		}),
	];
}

/**
 * A section's column: its heading, then its entries spaced and ruled as the stream's are.
 * Spacing is a margin on each entry, so the space under the heading differs from the space
 * between entries while the heading stays a plain child that sticks.
 */
function sectionRules() {
	return [
		flex(),
		flexCol(),
		raw({
			scrollMarginBlockStart: "var(--ui-post-stream-offset, 0px)",
			[`${IN_SECTION} ${ENTRY}`]: { position: "relative" },
			[`${IN_SECTION} ${HEADING} + ${ENTRY}`]: {
				marginBlockStart: "var(--ui-post-stream-entries-padding, 1.25rem)",
			},
			[`${IN_SECTION} ${ENTRY} + ${ENTRY}`]: {
				marginBlockStart: "var(--ui-post-stream-gap, 2.5rem)",
			},
			[`${ROWS} > ${SCOPE} > ${ENTRY} + ${ENTRY}`]: {
				marginBlockStart: "var(--ui-post-stream-gap, 1.5rem)",
			},
			[`${IN_SECTION} ${RULED}::before`]: hairline("var(--ui-post-stream-gap, 2.5rem)"),
			[`${ROWS} > ${SCOPE} > ${RULED}::before`]: hairline("var(--ui-post-stream-gap, 1.5rem)"),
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

	/**
	 * Every native `<section>` attribute; its `id` is the target a jump link scrolls to, kept
	 * clear of a sticky bar by `--ui-post-stream-offset`.
	 */
	export interface SectionProps extends TagProps<"section"> {}

	/** What a section shares with its heading. */
	export interface SectionContext {
		/** The heading's `id`, which names the section. */
		headingId: string;
		/** The section's own heading level, one above its entries' titles. */
		level: HeadingLevel;
	}

	/** Every native heading attribute; its children are the section's label. */
	export interface HeadingProps extends TagProps<"h2"> {}
}

/**
 * Renders the stream as a column. Entries placed directly inside are divided by hairlines;
 * {@link PostStream.Section} children group them under headings instead. Headings stick
 * under `--ui-post-stream-offset`, which a page with a sticky bar sets to its height; the
 * rest of {@link PostStream.CustomProperties} restyle headings and hairlines.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the stream.
 * @example
 * <PostStream>
 * 	<PostStream.Section id="2026-11">
 * 		<PostStream.Heading>November 2026</PostStream.Heading>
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
 * A headed group of entries, named by its {@link PostStream.Heading}. The heading takes the
 * ambient heading level and the entries one level below it, so with `<HeadingScope level={2}>`
 * around the stream, sections read h2 and titles h3.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the section.
 * @example
 * <PostStream.Section id="year-2025">
 * 	<PostStream.Heading>2025</PostStream.Heading>
 * 	<PostEntry layout="row">…</PostEntry>
 * </PostStream.Section>
 */
PostStream.Section = function PostStreamSection(
	handle: Handle<PostStream.SectionProps, PostStream.SectionContext>,
) {
	let headingId = `post-stream-${handle.id}`;
	return () => {
		let { children, mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(handle);
		handle.context.set({ headingId, level });
		return (
			<section
				data-slot="post-stream-section"
				aria-labelledby={headingId}
				{...rest}
				data-post-stream-part="section"
				mix={mergeMix(sectionRules(), mix)}
			>
				<HeadingScope level={Math.min(level + 1, 6) as HeadingLevel} data-post-stream-part="scope">
					{children}
				</HeadingScope>
			</section>
		);
	};
};

/**
 * A section's label at the section's heading level, sticking to the top for as long as its
 * section is on screen, on the page's background, so entries scroll under it. Inside a
 * {@link PostStream.Section} its `id` is the section's, which keeps the section named by it.
 *
 * @param handle Runtime handle carrying the host heading element's props.
 * @returns The render function producing the heading.
 * @example <PostStream.Heading>November 2026</PostStream.Heading>
 */
PostStream.Heading = function PostStreamHeading(handle: Handle<PostStream.HeadingProps>) {
	return () => {
		let { id, mix, ...rest } = handle.props;
		let context = handle.context.get(PostStream.Section) as PostStream.SectionContext | undefined;
		let level = context?.level ?? resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<Tag
				data-slot="post-stream-heading"
				{...rest}
				id={context?.headingId ?? id}
				data-post-stream-part="heading"
				data-heading-level={level}
				mix={mergeMix(
					[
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
					],
					mix,
				)}
			/>
		);
	};
};
