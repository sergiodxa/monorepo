/**
 * One post in any list of posts as composable parts (kind, date, title and its link, lead or
 * full body, meta row) laid out in one of three layouts, so the same parts serve a stacked
 * feed, a log with the kind in a margin column, or a dense one-line index.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw, vars } from "@sdxc/u/general";
import { container, flex, flexCol, grid, items } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, minIs, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import {
	balance,
	leading,
	pretty,
	tabularNums,
	text,
	textDecoration,
	tracking,
} from "@sdxc/u/typography";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

import { gapAfterMark, resetInnerGap } from "./styles/inner-gap.js";

/**
 * Container a `margin` or `row` entry names, so its layout follows the column it sits in, not
 * the page. A `stack` entry names none and sizes from its content inside a shrink-to-fit parent.
 */
const CONTAINER_NAME = "ui-post-entry";

/** Entry width from which `margin` moves the kind into its column and `row` fits one line. */
const WIDE_WIDTH = "36rem";

/** The wide `row` layout's date column, set before the kind's gutter. */
const DATE_COLUMN = "var(--ui-post-entry-date-width, 6.5rem)";

/** How {@link PostEntry.Date} writes its day when the caller passes no `format`. */
const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: "medium" };

/**
 * Selects an entry's kind among the grid's children, by the part marker the kit owns, so a
 * caller's own `data-slot` on a part leaves the layout intact.
 */
const KIND = "[data-post-entry-part='kind']";

/** Selects an entry's date among the grid's children. */
const DATE = "[data-post-entry-part='date']";

/** Selects an entry's title among the grid's children. */
const TITLE = "[data-post-entry-part='title']";

/**
 * Selects a date written after the title, which a narrow `row` entry moves to the meta line;
 * a date written before the title stays in the gutter under the kind.
 */
const DATE_IN_META = `${TITLE} ~ ${DATE}`;

/**
 * Selects a narrow `row`'s grid whose date moves to the meta line: a third column splits the
 * text column so the date, placed after every part but the meta, shares the meta's last line,
 * with a middot between them standing in for the column gap.
 */
const HAS_DATE_IN_META = `&:has(> ${DATE_IN_META})`;

/** Selects an entry's meta row among the grid's children. */
const META = "[data-post-entry-part='meta']";

/**
 * Prop types for {@link PostEntry} and its compound parts.
 */
export namespace PostEntry {
	/**
	 * `stack` sets every part in one column; `margin` moves the kind into a narrow column on
	 * the left once the entry is wide enough; `row` sets kind, title and meta on one dense
	 * line, like a row of an index, with any lead or body under the title.
	 */
	export type Layout = "stack" | "margin" | "row";

	/**
	 * The custom properties the entry's parts read, set on the entry through `mix` or `style`.
	 * Each one falls back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** Space between the parts; 0.5rem, or 0.25rem between a `row`'s lines. */
		"--ui-post-entry-gap"?: string;
		/** The kind's column in `margin` and `row`; declared by the entry, so set it through `style`. */
		"--ui-post-entry-gutter"?: string;
		/** The title's size; declared by the entry per layout, so set it through `style`. */
		"--ui-post-entry-title-size"?: string;
		/** The title's text colour, so a selected row can recolour it from the entry. */
		"--ui-post-entry-title-fg"?: string;
		/** The title's typeface. */
		"--ui-post-entry-title-font-family"?: string;
		/** The title's weight. */
		"--ui-post-entry-title-font-weight"?: string;
		/** The title link's text colour under the pointer. */
		"--ui-post-entry-title-hover-fg"?: string;
		/** The colour of the title link's underline under the pointer; its text colour by default. */
		"--ui-post-entry-title-hover-decoration-color"?: string;
		/** The kind's text colour. */
		"--ui-post-entry-kind-fg"?: string;
		/** The kind's typeface. */
		"--ui-post-entry-kind-font-family"?: string;
		/** The kind's size. */
		"--ui-post-entry-kind-font-size"?: string;
		/** The kind's weight. */
		"--ui-post-entry-kind-font-weight"?: string;
		/** The kind's letter spacing. */
		"--ui-post-entry-kind-letter-spacing"?: string;
		/** The kind's text transform; `uppercase` by default. */
		"--ui-post-entry-kind-text-transform"?: string;
		/** The lead's text colour. */
		"--ui-post-entry-lead-fg"?: string;
		/** The meta row's text and middot colour. */
		"--ui-post-entry-meta-fg"?: string;
		/** The meta row's typeface. */
		"--ui-post-entry-meta-font-family"?: string;
		/** The meta row's size. */
		"--ui-post-entry-meta-font-size"?: string;
		/** The date's text colour. */
		"--ui-post-entry-date-fg"?: string;
		/** The date's typeface. */
		"--ui-post-entry-date-font-family"?: string;
		/** The date's size. */
		"--ui-post-entry-date-font-size"?: string;
		/** The width of the date's column in a wide `row`. */
		"--ui-post-entry-date-width"?: string;
		/** A featured entry's surface. */
		"--ui-post-entry-featured-bg"?: string;
		/** A featured entry's border colour. */
		"--ui-post-entry-featured-border-color"?: string;
		/** The colour of a featured entry's thick leading edge. */
		"--ui-post-entry-featured-edge-color"?: string;
		/** The width of a featured entry's leading edge; 4px by default. */
		"--ui-post-entry-featured-edge-width"?: string;
	}

	/** Every native `<article>` attribute, plus the entry's layout and emphasis. */
	export interface Props extends TagProps<"article"> {
		/** @default "stack" */
		layout?: Layout;
		/** Sets the entry on a tinted brand surface with a larger title, for a pinned post. */
		featured?: boolean;
	}

	/** Every native `<p>` attribute; holds the kind's text or a {@link PostEntry.KindLink}. */
	export interface KindProps extends TagProps<"p"> {}

	/** Every native `<a>` attribute; `href` is the list narrowed to this kind. */
	export type KindLinkProps = TagProps<"a">;

	/** Every native heading attribute; holds the title's text or a {@link PostEntry.TitleLink}. */
	export interface TitleProps extends TagProps<"h1"> {}

	/**
	 * Every native `<a>` attribute, `rel` and `aria-current` included; `href` is the post's
	 * page, or the linked site for a bookmark.
	 */
	export type TitleLinkProps = TagProps<"a">;

	/** Every native `<time>` attribute, plus the day it states and how it is written. */
	export interface DateProps extends Omit<TagProps<"time">, "datetime"> {
		/** The day, `YYYY-MM-DD`, read as a calendar date in UTC. */
		date: string;
		/** @default "en-US" */
		locale?: string;
		/** @default { dateStyle: "medium" } */
		format?: Intl.DateTimeFormatOptions;
		/** Replaces the formatted day as the visible text; `datetime` still carries `date`. */
		children?: RemixNode;
	}

	/** Every native `<p>` attribute. */
	export interface LeadProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute. */
	export interface BodyProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; each child element is one meta item. */
	export interface MetaProps extends TagProps<"div"> {}
}

/**
 * The parts' grid inside the entry, laid out per layout: a flex column for `stack` and on a
 * narrow `margin`; from {@link WIDE_WIDTH} a gutter column for the kind beside everything else,
 * or kind, title and meta across one line for `row`.
 */
function partsLayout() {
	return [
		flex(),
		flexCol(),
		raw({ gap: "var(--ui-post-entry-gap, 0.5rem)" }),
		when("&[data-layout='row']", [
			grid(),
			raw({
				gridTemplateColumns: "var(--ui-post-entry-gutter) minmax(0, 1fr)",
				columnGap: "1rem",
				rowGap: "var(--ui-post-entry-gap, 0.25rem)",
				alignItems: "baseline",
				[`& > :not(${KIND})`]: { gridColumn: "2" },
				[`& > ${KIND}`]: { gridColumn: "1", gridRow: "1" },
				[`& > ${DATE}`]: { gridColumn: "1", gridRow: "1" },
				[`&:has(> ${KIND}) > ${DATE}`]: { gridRow: "2" },
				[`&:not(:has(> ${KIND}))`]: { gridTemplateColumns: "minmax(0, 1fr)" },
				[`&:not(:has(> ${KIND})) > *`]: { gridColumn: "1" },
				[`&:has(> ${DATE}):not(:has(> ${KIND}))`]: {
					gridTemplateColumns: "var(--ui-post-entry-gutter) minmax(0, 1fr)",
				},
				[`&:has(> ${DATE}):not(:has(> ${KIND})) > :not(${DATE})`]: { gridColumn: "2" },
				[`@container ${CONTAINER_NAME} (width < ${WIDE_WIDTH})`]: {
					[HAS_DATE_IN_META]: {
						gridTemplateColumns: "var(--ui-post-entry-gutter) auto minmax(0, 1fr)",
					},
					[`${HAS_DATE_IN_META} > :not(${KIND})`]: { gridColumn: "2 / -1" },
					[`${HAS_DATE_IN_META} > ${DATE_IN_META}`]: {
						gridColumn: "2",
						gridRow: "auto",
						order: 1,
						paddingBlockStart: "0",
					},
					[`${HAS_DATE_IN_META} > ${META}`]: { gridColumn: "3", order: 2 },
					[`${HAS_DATE_IN_META}:has(> ${META}) > ${DATE_IN_META}`]: {
						marginInlineEnd: "calc(0.5em - 1rem)",
					},
					[`${HAS_DATE_IN_META}:has(> ${META}) > ${DATE_IN_META}::after`]: {
						content: '"·"',
						marginInlineStart: "0.5em",
						color: "var(--ui-post-entry-meta-fg, var(--ui-neutral-fg-muted))",
					},
					[`${HAS_DATE_IN_META}:not(:has(> ${KIND}))`]: {
						gridTemplateColumns: "auto minmax(0, 1fr)",
					},
					[`${HAS_DATE_IN_META}:not(:has(> ${KIND})) > *`]: { gridColumn: "1 / -1" },
					[`${HAS_DATE_IN_META}:not(:has(> ${KIND})) > ${DATE_IN_META}`]: { gridColumn: "1" },
					[`${HAS_DATE_IN_META}:not(:has(> ${KIND})) > ${META}`]: { gridColumn: "2" },
				},
			}),
			at(WIDE_WIDTH, CONTAINER_NAME, [
				raw({
					gridTemplateColumns: "var(--ui-post-entry-gutter) minmax(0, 1fr) auto",
					[`& > ${KIND}`]: { gridRow: "1" },
					[`& > ${TITLE}`]: { gridColumn: "2", gridRow: "1" },
					[`& > ${META}`]: { gridColumn: "3", gridRow: "1", justifySelf: "end" },
					[`& > :not(${KIND}, ${TITLE}, ${META})`]: { gridColumn: "2 / -1" },
					[`&:not(:has(> ${KIND}))`]: { gridTemplateColumns: "minmax(0, 1fr) auto" },
					[`&:not(:has(> ${KIND})) > ${TITLE}`]: { gridColumn: "1" },
					[`&:not(:has(> ${KIND})) > ${META}`]: { gridColumn: "2" },
					[`&:not(:has(> ${KIND})) > :not(${TITLE}, ${META})`]: { gridColumn: "1 / -1" },
					[`&:has(> ${DATE})`]: {
						gridTemplateColumns: `${DATE_COLUMN} var(--ui-post-entry-gutter) minmax(0, 1fr) auto`,
					},
					[`&:has(> ${DATE}) > ${DATE}`]: { gridColumn: "1", gridRow: "1" },
					[`&:has(> ${DATE}) > ${KIND}`]: { gridColumn: "2" },
					[`&:has(> ${DATE}) > ${TITLE}`]: { gridColumn: "3" },
					[`&:has(> ${DATE}) > ${META}`]: { gridColumn: "4" },
					[`&:has(> ${DATE}) > :not(${DATE}, ${KIND}, ${TITLE}, ${META})`]: {
						gridColumn: "3 / -1",
					},
					[`&:has(> ${DATE}):not(:has(> ${KIND}))`]: {
						gridTemplateColumns: `${DATE_COLUMN} minmax(0, 1fr) auto`,
					},
					[`&:has(> ${DATE}):not(:has(> ${KIND})) > ${TITLE}`]: { gridColumn: "2" },
					[`&:has(> ${DATE}):not(:has(> ${KIND})) > ${META}`]: { gridColumn: "3" },
					[`&:has(> ${DATE}):not(:has(> ${KIND})) > :not(${DATE}, ${TITLE}, ${META})`]: {
						gridColumn: "2 / -1",
					},
				}),
			]),
		]),
		when(
			"&[data-layout='margin']",
			at(WIDE_WIDTH, CONTAINER_NAME, [
				grid(),
				raw({
					gridTemplateColumns: "var(--ui-post-entry-gutter) minmax(0, 1fr)",
					columnGap: "1.5rem",
					rowGap: "var(--ui-post-entry-gap, 0.5rem)",
					alignContent: "start",
					[`& > :not(${KIND})`]: { gridColumn: "2" },
					[`& > ${KIND}`]: { gridColumn: "1", gridRow: "1", paddingBlockStart: "0.3em" },
					[`& > ${DATE}`]: { gridColumn: "1", gridRow: "1", paddingBlockStart: "0.3em" },
					[`&:has(> ${KIND}) > ${DATE}`]: { gridRow: "2", paddingBlockStart: "0" },
				}),
			]),
		),
	];
}

/**
 * Renders the entry as an `<article>`; a `margin` or `row` entry is its own size container, so
 * its layout answers to the column the list gives it, and a `stack` entry sizes from its content.
 * Restyle its parts by setting {@link PostEntry.CustomProperties} on the entry.
 *
 * @param handle Runtime handle carrying the host `<article>`'s props.
 * @returns The render function producing the entry.
 * @example
 * <PostEntry layout="margin">
 * 	<PostEntry.Kind>Note</PostEntry.Kind>
 * 	<PostEntry.Title>
 * 		<PostEntry.TitleLink href="/notes/cache-keys">Cache keys are an API</PostEntry.TitleLink>
 * 	</PostEntry.Title>
 * 	<PostEntry.Lead>Why a key's shape outlives the code that wrote it.</PostEntry.Lead>
 * 	<PostEntry.Meta>
 * 		<time datetime="2026-11-12">Nov 12</time>
 * 		<span>4 min read</span>
 * 	</PostEntry.Meta>
 * </PostEntry>
 * @example
 * <PostEntry featured>
 * 	<PostEntry.Title>The slow web</PostEntry.Title>
 * </PostEntry>
 */
export function PostEntry(handle: Handle<PostEntry.Props>) {
	return () => {
		let { children, featured = false, layout = "stack", mix, ...rest } = handle.props;
		return (
			<article
				data-slot="post-entry"
				{...rest}
				data-layout={layout}
				data-featured={featured ? "" : undefined}
				mix={mergeMix(
					[
						...(layout === "stack" ? [] : [container(CONTAINER_NAME)]),
						minIs(0),
						vars({
							"ui-post-entry-gutter": layout === "row" ? "4.5rem" : "6.5rem",
							"ui-post-entry-title-size": layout === "row" ? "1.0625rem" : "1.375rem",
						}),
						when("&[data-featured]", [
							vars({ "ui-post-entry-title-size": "clamp(1.625rem, 1.3rem + 1.4vw, 2.125rem)" }),
							p(6),
							rounded("lg"),
							raw({
								backgroundColor: "var(--ui-post-entry-featured-bg, var(--ui-brand-bg-tint))",
								border:
									"1px solid var(--ui-post-entry-featured-border-color, var(--ui-brand-border))",
								borderInlineStart:
									"var(--ui-post-entry-featured-edge-width, 4px) solid var(--ui-post-entry-featured-edge-color, var(--ui-brand-bg-solid))",
							}),
						]),
					],
					mix,
				)}
			>
				<div data-slot="post-entry-parts" data-layout={layout} mix={partsLayout()}>
					{children}
				</div>
			</article>
		);
	};
}

/**
 * The post's kind as a small upper-case label. In the `margin` layout it fills the gutter
 * column; in `row` it fills the fixed first column, so kinds align down the list. Wrap its
 * text in {@link PostEntry.KindLink} to link the list narrowed to that kind.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the label.
 * @example <PostEntry.Kind>Note</PostEntry.Kind>
 */
PostEntry.Kind = function PostEntryKind(handle: Handle<PostEntry.KindProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="post-entry-kind"
				{...rest}
				data-post-entry-part="kind"
				mix={mergeMix(
					[
						m(0),
						text("xs"),
						leading("snug"),
						raw({
							fontFamily: "var(--ui-post-entry-kind-font-family, inherit)",
							fontSize: "var(--ui-post-entry-kind-font-size, var(--ui-text-xs, 0.75rem))",
							fontWeight: "var(--ui-post-entry-kind-font-weight, 600)",
							letterSpacing:
								"var(--ui-post-entry-kind-letter-spacing, var(--ui-tracking-wider, 0.05em))",
							textTransform: "var(--ui-post-entry-kind-text-transform, uppercase)",
							color: "var(--ui-post-entry-kind-fg, var(--ui-brand-fg))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The kind's link, in the kind's colour and underlined under the pointer, so the label reads
 * as type until a reader reaches for it.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example
 * <PostEntry.Kind>
 * 	<PostEntry.KindLink href="/?type=links">Link</PostEntry.KindLink>
 * </PostEntry.Kind>
 */
PostEntry.KindLink = function PostEntryKindLink(handle: Handle<PostEntry.KindLinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="post-entry-kind-link"
				{...rest}
				mix={mergeMix(
					[
						fg("inherit"),
						textDecoration("none"),
						rounded("sm"),
						hover(textDecoration("underline")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The post's title in the heading element matching the nearest ambient heading level, `<h1>`
 * where nothing supplies one; the size follows the entry's layout and featured state. Its
 * children are the title's text or a {@link PostEntry.TitleLink}, plus anything set beside it,
 * such as a `LinkHost` chip.
 *
 * @param handle Runtime handle carrying the host heading element's props.
 * @returns The render function producing the heading.
 * @example <PostEntry.Title>A short note</PostEntry.Title>
 * @example
 * <PostEntry.Title>
 * 	<PostEntry.TitleLink href={url} rel="noreferrer">An RFC worth reading</PostEntry.TitleLink>{" "}
 * 	<LinkHost href={url} variant="chip" />
 * </PostEntry.Title>
 */
PostEntry.Title = function PostEntryTitle(handle: Handle<PostEntry.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<Tag
				data-slot="post-entry-title"
				{...rest}
				data-post-entry-part="title"
				data-heading-level={level}
				mix={mergeMix(
					[
						m(0),
						raw({
							fontFamily: "var(--ui-post-entry-title-font-family, inherit)",
							fontSize: "var(--ui-post-entry-title-size)",
							fontWeight: "var(--ui-post-entry-title-font-weight, 600)",
						}),
						leading("tight"),
						tracking("tight"),
						balance(),
						raw({ color: "var(--ui-post-entry-title-fg, var(--ui-neutral-fg-emphasis))" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The title's link, reading as type until hovered, when it underlines in the brand colour.
 * Every native attribute lands on the `<a>`, so a list row marks the open post with
 * `aria-current` and a bookmark sets its own `rel`.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example
 * <PostEntry.Title>
 * 	<PostEntry.TitleLink href="/notes/a" aria-current="page">A</PostEntry.TitleLink>
 * </PostEntry.Title>
 */
PostEntry.TitleLink = function PostEntryTitleLink(handle: Handle<PostEntry.TitleLinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="post-entry-title-link"
				{...rest}
				mix={mergeMix(
					[
						fg("inherit"),
						textDecoration("none"),
						rounded("sm"),
						hover([
							textDecoration("underline"),
							raw({
								color: "var(--ui-post-entry-title-hover-fg, var(--ui-brand-fg))",
								textDecorationColor:
									"var(--ui-post-entry-title-hover-decoration-color, currentColor)",
							}),
						]),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day the post went out as a `<time>`, in `locale` and UTC. A wide `row` gives it a column
 * before the kind wherever it is written. A narrow `row` sets a date written before the title
 * under the kind, and one written after the title at the start of the meta line, led into it by
 * a middot. In `margin` it sits in the gutter under the kind.
 *
 * @param handle Runtime handle carrying the host `<time>`'s props.
 * @returns The render function producing the date.
 * @example <PostEntry.Date date="2026-11-12" />
 * @example <PostEntry.Date date="2026-11-12" format={{ month: "short", day: "numeric" }} />
 */
PostEntry.Date = function PostEntryDate(handle: Handle<PostEntry.DateProps>) {
	return () => {
		let {
			children,
			date,
			format = DEFAULT_DATE_FORMAT,
			locale = "en-US",
			mix,
			...rest
		} = handle.props;
		return (
			<time
				data-slot="post-entry-date"
				{...rest}
				data-post-entry-part="date"
				datetime={date}
				mix={mergeMix(
					[
						m(0),
						text("sm"),
						leading("snug"),
						tabularNums(),
						raw({
							fontFamily: "var(--ui-post-entry-date-font-family, inherit)",
							fontSize: "var(--ui-post-entry-date-font-size, var(--ui-text-sm, 0.875rem))",
							color: "var(--ui-post-entry-date-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			>
				{children ??
					new Intl.DateTimeFormat(locale, { ...format, timeZone: "UTC" }).format(
						new Date(`${date}T00:00:00Z`),
					)}
			</time>
		);
	};
};

/**
 * The post's summary, a paragraph in the body colour that a reader picks the post by.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the paragraph.
 * @example <PostEntry.Lead>Why a key's shape outlives the code that wrote it.</PostEntry.Lead>
 */
PostEntry.Lead = function PostEntryLead(handle: Handle<PostEntry.LeadProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="post-entry-lead"
				{...rest}
				data-post-entry-part="lead"
				mix={mergeMix(
					[
						m(0),
						raw({ color: "var(--ui-post-entry-lead-fg, var(--ui-neutral-fg))" }),
						leading("relaxed"),
						pretty(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The post shown in full where it is listed, such as a short note; it holds any rendered
 * content, a `Typeset` included, at the entry's measure.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 * @example <PostEntry.Body><Typeset preset="docs">{note}</Typeset></PostEntry.Body>
 */
PostEntry.Body = function PostEntryBody(handle: Handle<PostEntry.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="post-entry-body"
				{...rest}
				data-post-entry-part="body"
				mix={mergeMix([minIs(0), fg("neutral")], mix)}
			/>
		);
	};
};

/**
 * The facts under a post (date, reading time, host, tags) as one wrapping row, each child
 * element an item and every item after the first led by a middot. In the `row` layout it
 * takes the line's last column, aligned to the end.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 * @example
 * <PostEntry.Meta>
 * 	<time datetime="2026-11-12">Nov 12, 2026</time>
 * 	<span>8 min read</span>
 * 	<TagList>…</TagList>
 * </PostEntry.Meta>
 */
PostEntry.Meta = function PostEntryMeta(handle: Handle<PostEntry.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="post-entry-meta"
				{...rest}
				data-post-entry-part="meta"
				mix={mergeMix(
					[
						flex(),
						items("baseline"),
						raw({ flexWrap: "wrap", columnGap: "0.5em", rowGap: "0.25em" }),
						resetInnerGap(),
						text("sm"),
						leading("snug"),
						raw({
							fontFamily: "var(--ui-post-entry-meta-font-family, inherit)",
							fontSize: "var(--ui-post-entry-meta-font-size, var(--ui-text-sm, 0.875rem))",
							color: "var(--ui-post-entry-meta-fg, var(--ui-neutral-fg-muted))",
						}),
						when(
							"& > * + *::before",
							raw({
								content: '"·"',
								marginInlineEnd: gapAfterMark("0.5em"),
								color: "var(--ui-post-entry-meta-fg, var(--ui-neutral-fg-muted))",
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};
