/**
 * A course or book curriculum assembled from parts: parts with their totals, each a list of
 * numbered lessons a visitor can open for subtopics or a preview link, under a totals row,
 * so "what's inside" reads at a glance and in depth without leaving the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ChevronRightIcon } from "@sdxc/icons";
import { combine, raw, mergeMix } from "@sdxc/u/general";
import { container, vstack } from "@sdxc/u/layout";
import { at, motionSafe } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { Badge } from "../components/badge.js";
import { HeadingScope, resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** Container the parts' column step queries. */
const CONTAINER = "ui-landing-curriculum";

/** Translucent line between lessons. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** Arrangement {@link Curriculum} applies when `layout` is omitted. */
const DEFAULT_LAYOUT: Curriculum.Layout = "columns";

/** Width of the chevron track at a lesson row's inline start. */
const CHEVRON_TRACK = "1rem";

/** Width of the lesson-number track, wide enough for three mono digits. */
const NUMBER_TRACK = "2rem";

/** Gap between a lesson row's tracks. */
const TRACK_GAP = "0.75rem";

/** How far a lesson's body is indented, so it starts under the title. */
const BODY_INDENT = `calc(${CHEVRON_TRACK} + ${NUMBER_TRACK} + 2 * ${TRACK_GAP})`;

/** The marker attribute a lesson row's layout selects its parts by. */
const PART = "data-curriculum-part";

/**
 * Prop types for {@link Curriculum} and its compound parts.
 */
export namespace Curriculum {
	/**
	 * How parts sit: side by side from the `lg` container (`columns`), or one under the
	 * other at every width (`stack`) for a course with many or long parts.
	 */
	export type Layout = "columns" | "stack";

	/** Value {@link Curriculum} provides to its parts. */
	export interface Context {
		/** How parts sit. */
		layout: Layout;
	}

	/** Value {@link Curriculum.Lesson} provides to its row. */
	export interface LessonContext {
		/** Whether the lesson opens, making its row a disclosure summary. */
		expandable: boolean;
	}

	/** Every native `<div>` attribute of the curriculum, plus its arrangement. */
	export interface Props extends TagProps<"div"> {
		/** Arrangement. Defaults to {@link DEFAULT_LAYOUT}. */
		layout?: Layout;
	}

	/** Every native `<div>` attribute of the parts' grid. */
	export interface PartsProps extends TagProps<"div"> {}

	/** Every native `<section>` attribute of one part. */
	export interface PartProps extends TagProps<"section"> {}

	/** Every native `<header>` attribute of a part's title block. */
	export interface PartHeaderProps extends TagProps<"header"> {}

	/** Every native heading attribute of a part's title. */
	export interface PartTitleProps extends TagProps<"h3"> {}

	/** Every native `<p>` attribute of a part's totals. */
	export interface PartMetaProps extends TagProps<"p"> {}

	/** Every native `<ol>` attribute of a part's lessons. */
	export interface LessonsProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute of one lesson, plus whether it opens. */
	export interface LessonProps extends TagProps<"li"> {
		/**
		 * Makes the lesson a native disclosure: its {@link Curriculum.Row} becomes the summary
		 * with a chevron, and its {@link Curriculum.Body} opens under it.
		 */
		expandable?: boolean;
		/** Starts an expandable lesson open. */
		open?: boolean;
	}

	/** Every native attribute of the lesson's row. */
	export interface RowProps extends TagProps<"summary"> {}

	/** Every native `<span>` attribute of a row cell. */
	export interface CellProps extends TagProps<"span"> {}

	/** Every {@link Badge} prop of the flag after a lesson's title. */
	export interface BadgeProps extends Badge.Props {}

	/** Every native `<div>` attribute of what opens under the row. */
	export interface BodyProps extends TagProps<"div"> {}
}

/**
 * Stacks its children 2.5rem apart: totals such as a `StatStrip`, then the
 * {@link Curriculum.Parts}, which read `layout` through context.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the curriculum's markup.
 * @example
 * <Curriculum>
 * 	<StatStrip>{totals}</StatStrip>
 * 	<Curriculum.Parts>
 * 		<Curriculum.Part>
 * 			<Curriculum.PartHeader><Curriculum.PartTitle>{t("part.one")}</Curriculum.PartTitle></Curriculum.PartHeader>
 * 			<Curriculum.Lessons>{lessons}</Curriculum.Lessons>
 * 		</Curriculum.Part>
 * 	</Curriculum.Parts>
 * </Curriculum>
 */
export function Curriculum(handle: Handle<Curriculum.Props, Curriculum.Context>) {
	return () => {
		let { layout, mix, ...rest } = handle.props;
		let resolvedLayout = layout ?? DEFAULT_LAYOUT;
		handle.context.set({ layout: resolvedLayout });

		return (
			<div
				data-slot="curriculum"
				{...rest}
				data-layout={resolvedLayout}
				mix={mergeMix(
					[
						container(CONTAINER),
						vstack({ gap: 10, align: "stretch" }),
						raw({ inlineSize: "100%" }),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The parts' grid, opening a heading scope so part titles sit one level under the band's title.
 *
 * @param handle Runtime handle carrying the grid's props.
 * @returns The render function producing the grid.
 */
Curriculum.Parts = function CurriculumParts(handle: Handle<Curriculum.PartsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = handle.context.get(Curriculum) as Curriculum.Context | undefined;
		return (
			<HeadingScope>
				<div
					data-slot="curriculum-parts"
					{...rest}
					mix={mergeMix([parts(context?.layout ?? DEFAULT_LAYOUT)], mix)}
				/>
			</HeadingScope>
		);
	};
};

/**
 * The parts' grid in one rule: one column, then, for `columns`, every part in one row of
 * equal tracks from the `lg` container whatever their count.
 */
function parts(layout: Curriculum.Layout) {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			alignItems: "start",
			rowGap: "3rem",
			columnGap: "2.5rem",
		}),
		layout === "columns"
			? at(
					"lg",
					CONTAINER,
					raw({
						gridTemplateColumns: "none",
						gridAutoFlow: "column",
						gridAutoColumns: "minmax(0, 1fr)",
					}),
				)
			: [],
	]);
}

/**
 * One part: a {@link Curriculum.PartHeader} over its {@link Curriculum.Lessons}, 1rem apart.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the part's markup.
 */
Curriculum.Part = function CurriculumPart(handle: Handle<Curriculum.PartProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<section
				data-slot="curriculum-part"
				{...rest}
				mix={mergeMix([vstack({ gap: 4, align: "stretch" }), raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/**
 * A part's {@link Curriculum.PartTitle} with its {@link Curriculum.PartMeta} close under it.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header.
 */
Curriculum.PartHeader = function CurriculumPartHeader(handle: Handle<Curriculum.PartHeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="curriculum-part-header"
				{...rest}
				mix={mergeMix([vstack({ gap: 1, align: "start" })], mix)}
			/>
		);
	};
};

/**
 * The part's title, a heading at the ambient depth.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
Curriculum.PartTitle = function CurriculumPartTitle(handle: Handle<Curriculum.PartTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				data-slot="curriculum-part-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "var(--ui-text-xl, 1.25rem)",
							lineHeight: "1.75rem",
							fontWeight: "600",
							letterSpacing: "-0.01em",
							color: "var(--ui-neutral-fg-emphasis)",
							textWrap: "balance",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The part's totals, such as "5 chapters · 112 pages", in muted mono.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the totals.
 */
Curriculum.PartMeta = function CurriculumPartMeta(handle: Handle<Curriculum.PartMetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="curriculum-part-meta"
				{...rest}
				mix={mergeMix([monoMeta(), raw({ margin: "0" })], mix)}
			/>
		);
	};
};

/**
 * The part's lessons, ruled above every row and under the last.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
Curriculum.Lessons = function CurriculumLessons(handle: Handle<Curriculum.LessonsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <ol data-slot="curriculum-lessons" {...rest} mix={mergeMix([lessonList()], mix)} />;
	};
};

/** Mono, muted, tabular small print shared by part totals, lesson numbers and lesson meta. */
function monoMeta() {
	return raw({
		fontFamily: "var(--ui-font-mono, ui-monospace, monospace)",
		fontSize: "var(--ui-text-sm, 0.875rem)",
		lineHeight: "1.5rem",
		fontVariantNumeric: "tabular-nums",
		color: "var(--ui-neutral-fg-muted)",
	});
}

/** The lesson list: unstyled, with a hairline above every row and under the last. */
function lessonList() {
	return combine([
		raw({ listStyle: "none", margin: "0", padding: "0" }),
		when("& > li", raw({ borderBlockStart: `1px solid ${HAIRLINE}` })),
		when("& > li:last-child", raw({ borderBlockEnd: `1px solid ${HAIRLINE}` })),
	]);
}

/**
 * The row in one rule: chevron, number, title (with its badge) and meta tracks on a shared
 * first baseline, at least 44px tall, so the meta stays at the inline end however far the
 * title wraps, whatever order the cells are written in. Only an expandable row takes the
 * pointer cursor and hover underline.
 */
function lessonRow(expandable: boolean) {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: `${CHEVRON_TRACK} ${NUMBER_TRACK} minmax(0, 1fr) auto`,
			columnGap: TRACK_GAP,
			alignItems: "baseline",
			minBlockSize: "2.75rem",
			boxSizing: "border-box",
			paddingBlock: "0.625rem",
			cursor: expandable ? "pointer" : "default",
			listStyle: "none",
			outlineOffset: "2px",
		}),
		when("&::-webkit-details-marker", raw({ display: "none" })),
		when("&::marker", raw({ content: '""' })),
		when(`& > [${PART}=number]`, raw({ gridRow: "1", gridColumn: "2" })),
		when(`& > [${PART}=title]`, raw({ gridRow: "1", gridColumn: "3" })),
		when(`& > [${PART}=meta]`, raw({ gridRow: "1", gridColumn: "4" })),
		when(
			'& > [data-slot="curriculum-lesson-chevron"]',
			raw({
				gridRow: "1",
				gridColumn: "1",
				alignSelf: "start",
				display: "grid",
				placeItems: "center",
				blockSize: "1.5rem",
				color: "var(--ui-neutral-fg-muted)",
			}),
		),
		when(
			'& > [data-slot="curriculum-lesson-chevron"] > svg',
			raw({ inlineSize: "1rem", blockSize: "1rem" }),
		),
		when(
			'& > [data-slot="curriculum-lesson-chevron"] > svg',
			motionSafe(raw({ transition: "rotate 200ms" })),
		),
		expandable
			? when(
					`&:hover > [${PART}=title]`,
					raw({
						textDecoration: "underline",
						textUnderlineOffset: "0.2em",
						textDecorationThickness: "1px",
					}),
				)
			: [],
	]);
}

/**
 * One lesson. An `expandable` lesson is a native disclosure whose {@link Curriculum.Row} is
 * the summary and whose {@link Curriculum.Body} opens under the title, the chevron turning
 * while open; any other lesson is a static row with no chevron.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the lesson's list item.
 * @example
 * <Curriculum.Lesson expandable>
 * 	<Curriculum.Row>
 * 		<Curriculum.Number>03</Curriculum.Number>
 * 		<Curriculum.Title>{t("ch.measure")}<Curriculum.Badge>Preview</Curriculum.Badge></Curriculum.Title>
 * 		<Curriculum.Meta>22 pages</Curriculum.Meta>
 * 	</Curriculum.Row>
 * 	<Curriculum.Body><CheckList>{subtopics}</CheckList></Curriculum.Body>
 * </Curriculum.Lesson>
 */
Curriculum.Lesson = function CurriculumLesson(
	handle: Handle<Curriculum.LessonProps, Curriculum.LessonContext>,
) {
	return () => {
		let { children, expandable, open, ...rest } = handle.props;
		let isExpandable = expandable === true;
		handle.context.set({ expandable: isExpandable });

		return (
			<li data-slot="curriculum-lesson" {...rest}>
				{isExpandable ? (
					<details
						open={open}
						mix={[
							when(
								'&[open] > summary > [data-slot="curriculum-lesson-chevron"] > svg',
								raw({ rotate: "90deg" }),
							),
						]}
					>
						{children}
					</details>
				) : (
					children
				)}
			</li>
		);
	};
};

/**
 * The lesson's row: the chevron track, then the {@link Curriculum.Number},
 * {@link Curriculum.Title} and {@link Curriculum.Meta}. In an expandable lesson it is the
 * disclosure's `<summary>` with a chevron.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
Curriculum.Row = function CurriculumRow(handle: Handle<Curriculum.RowProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(Curriculum.Lesson) as Curriculum.LessonContext | undefined;
		let expandable = context?.expandable === true;
		let chevron = (
			<span data-slot="curriculum-lesson-chevron" aria-hidden="true" mix={[mirrorInRtl()]}>
				{expandable ? <ChevronRightIcon /> : null}
			</span>
		);
		let rowMix = mergeMix([lessonRow(expandable)], mix);

		if (expandable) {
			return (
				<summary data-slot="curriculum-lesson-row" {...rest} mix={rowMix}>
					{chevron}
					{children}
				</summary>
			);
		}
		return (
			<div data-slot="curriculum-lesson-row" {...rest} mix={rowMix}>
				{chevron}
				{children}
			</div>
		);
	};
};

/**
 * The lesson's number as shown, such as "01", in muted mono.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the number.
 */
Curriculum.Number = function CurriculumNumber(handle: Handle<Curriculum.CellProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="curriculum-lesson-number"
				{...rest}
				data-curriculum-part="number"
				mix={mergeMix([monoMeta()], mix)}
			/>
		);
	};
};

/**
 * The lesson's title, wrapping anywhere before it pushes the meta out of the row.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title.
 */
Curriculum.Title = function CurriculumTitle(handle: Handle<Curriculum.CellProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="curriculum-lesson-title"
				{...rest}
				data-curriculum-part="title"
				mix={mergeMix(
					[
						raw({
							fontSize: "var(--ui-text-base, 1rem)",
							lineHeight: "1.5rem",
							fontWeight: "500",
							color: "var(--ui-neutral-fg-emphasis)",
							textWrap: "pretty",
							overflowWrap: "anywhere",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A short flag after the title, such as "Free" or "Preview", as a brand {@link Badge}.
 *
 * @param handle Runtime handle carrying the badge's props.
 * @returns The render function producing the badge.
 */
Curriculum.Badge = function CurriculumBadge(handle: Handle<Curriculum.BadgeProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Badge
				variant="secondary"
				color="brand"
				data-slot="curriculum-lesson-badge"
				{...rest}
				mix={mergeMix([raw({ marginInlineStart: "0.5rem", verticalAlign: "0.0625rem" })], mix)}
			/>
		);
	};
};

/**
 * The lesson's length at the row's inline end, such as "18 pages" or "12 min".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the meta.
 */
Curriculum.Meta = function CurriculumMeta(handle: Handle<Curriculum.CellProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="curriculum-lesson-meta"
				{...rest}
				data-curriculum-part="meta"
				mix={mergeMix([monoMeta(), raw({ textAlign: "end", whiteSpace: "nowrap" })], mix)}
			/>
		);
	};
};

/**
 * What opens under an expandable lesson's row, starting under the title: subtopics, usually
 * a `CheckList`, and a preview link.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the body.
 */
Curriculum.Body = function CurriculumBody(handle: Handle<Curriculum.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="curriculum-lesson-body"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							alignItems: "stretch",
							gap: "0.75rem",
							paddingInlineStart: BODY_INDENT,
							paddingBlockEnd: "1rem",
							fontSize: "var(--ui-text-sm, 0.875rem)",
							lineHeight: "1.5rem",
							color: "var(--ui-neutral-fg)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
