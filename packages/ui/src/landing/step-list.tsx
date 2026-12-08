/**
 * Landing steps for a “how it works” band: numbered columns, or a timeline that walks one
 * story down a rule with a timestamp and product media per step. Each step is built from
 * title, body, meta and media parts; counters are CSS-driven so the list stays pure markup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import {
	combine,
	counterIncrement,
	counterReset,
	pseudoContent,
	raw,
	mergeMix,
} from "@sdxc/u/general";
import {
	absolute,
	container,
	gap,
	grid,
	gridTemplate,
	inlineFlex,
	items,
	justify,
	relative,
	vstack,
} from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bs, is, m, mbe } from "@sdxc/u/size";
import { after, before, not, when } from "@sdxc/u/state";
import { balance, font, leading, pretty, text, textAlign, weight } from "@sdxc/u/typography";

import { HeadingScope, resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { landingEmphasis } from "../styles/landing.js";

/** Look {@link StepList} draws when `variant` is omitted. */
const DEFAULT_VARIANT: StepList.Variant = "numbered";

/** Container the list's tracks and each timeline step's media column query. */
const LIST_CONTAINER = "ui-landing-step-list";

/** Translucent line connectors and the timeline rule draw with. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** Space between the timeline rule and a step's copy. */
const TIMELINE_INSET = "2rem";

/**
 * Prop types for {@link StepList} and its compound parts.
 */
export namespace StepList {
	/**
	 * `numbered` lays steps in counted columns; `timeline` runs them down a rule with a
	 * square marker each, an optional timestamp line and optional media.
	 */
	export type Variant = "numbered" | "timeline";

	/**
	 * Value {@link StepList} provides so each item draws for the list's look.
	 */
	export interface Context {
		/** Look every item in this list draws. */
		variant: Variant;
	}

	/**
	 * Props accepted by {@link StepList}.
	 */
	export interface Props extends TagProps<"ol"> {
		/** List look. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/** {@link StepList.Item} children, numbered by CSS counters. */
		children: RemixNode;
	}

	/** Every native `<li>` attribute; holds the step's {@link StepList.Title} and other parts. */
	export interface ItemProps extends TagProps<"li"> {}
}

/** Selects a step's timestamp line among the item's children. */
const META = "[data-step-list-part='meta']";

/** Selects a step's media among the item's children. */
const MEDIA = "[data-step-list-part='media']";

/** Selects the copy parts a timeline step stacks in its first column. */
const COPY =
	"[data-step-list-part='meta'], [data-step-list-part='title'], [data-step-list-part='body']";

/**
 * Lays steps in a responsive track. A sizing wrapper is the named container; the `<ol>`
 * holds the grid so the query can restyle a descendant. A numbered list sets every step in
 * one row from `xl` (64rem) with connectors between them; a timeline stays one column.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props and providing {@link StepList.Context}.
 * @returns The render function producing the list's markup.
 * @example
 * <StepList>
 * 	<StepList.Item>
 * 		<StepList.Title>{t("step.one")}</StepList.Title>
 * 		<StepList.Body>{t("step.one.body")}</StepList.Body>
 * 	</StepList.Item>
 * </StepList>
 * @example
 * <StepList variant="timeline">
 * 	<StepList.Item>
 * 		<StepList.Meta>14:02 UTC</StepList.Meta>
 * 		<StepList.Title>{t("incident.detect")}</StepList.Title>
 * 		<StepList.Body>{t("incident.detect.body")}</StepList.Body>
 * 		<StepList.Media>{probeCard}</StepList.Media>
 * 	</StepList.Item>
 * </StepList>
 */
export function StepList(handle: Handle<StepList.Props, StepList.Context>) {
	return () => {
		let { children, mix, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;

		handle.context.set({ variant: resolvedVariant });

		return (
			<div mix={[container(LIST_CONTAINER)]}>
				<HeadingScope>
					<ol
						{...rest}
						data-slot="step-list"
						data-variant={resolvedVariant}
						mix={mergeMix(
							[
								counterReset("ui-landing-step"),
								raw({ listStyle: "none", padding: "0", margin: "0" }),
								grid(),
								resolvedVariant === "timeline"
									? [gap(0), gridTemplate({ columns: "minmax(0, 1fr)" })]
									: [
											gap(8),
											/**
											 * Every step shares one row from the `xl` container, whatever the count,
											 * so connectors run step to step and no row is left short.
											 */
											combine([
												gridTemplate({ columns: "minmax(0, 1fr)" }),
												at(
													"xl",
													LIST_CONTAINER,
													raw({
														gridTemplateColumns: "none",
														gridAutoFlow: "column",
														gridAutoColumns: "minmax(0, 1fr)",
													}),
												),
											]),
										],
							],
							mix,
						)}
					>
						{children}
					</ol>
				</HeadingScope>
			</div>
		);
	};
}

/**
 * Numbered step: a quiet ringed disc with the step number, then the title and copy. The
 * connector to the next step runs between the two discs once the list lays out in columns.
 */
function numberedStep() {
	return [
		relative(),
		vstack({ align: "center", gap: 4 }),
		textAlign("center"),
		counterIncrement("ui-landing-step"),
		before([
			pseudoContent("counter(ui-landing-step)"),
			inlineFlex(),
			items("center"),
			justify("center"),
			is(10),
			bs(10),
			mbe(2),
			rounded("full"),
			raw({
				backgroundColor: "transparent",
				boxShadow: `inset 0 0 0 1px ${HAIRLINE}`,
				color: "var(--ui-neutral-fg-emphasis)",
			}),
			text("base"),
			weight("semibold"),
		]),
		not(
			":last-child",
			after(
				combine([
					pseudoContent('""'),
					absolute(),
					raw({
						insetBlockStart: "1.25rem",
						insetInlineStart: "calc(50% + 1.75rem)",
						inlineSize: "calc(100% - 1.5rem)",
						blockSize: "1px",
						backgroundColor: HAIRLINE,
						display: "none",
					}),
					at("xl", LIST_CONTAINER, raw({ display: "block" })),
				]),
			),
		),
	];
}

/**
 * Timeline step: a hairline rule down the inline-start edge with a square brand marker
 * centred on the step's first line, the timestamp when there is one, else the title. Its
 * copy parts stack in one column; media sits under them, or beside them from `lg` up.
 */
function timelineStep() {
	return [
		relative(),
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			alignContent: "start",
			paddingInlineStart: TIMELINE_INSET,
			paddingBlockEnd: "2.5rem",
		}),
		textAlign("start"),
		counterIncrement("ui-landing-step"),
		before([
			pseudoContent('""'),
			absolute(),
			raw({
				insetBlock: "0",
				insetInlineStart: "calc(0.25rem - 0.5px)",
				inlineSize: "1px",
				backgroundColor: HAIRLINE,
			}),
		]),
		after([
			pseudoContent('""'),
			absolute(),
			raw({
				insetInlineStart: "0",
				insetBlockStart: "0.5rem",
				inlineSize: "0.5rem",
				blockSize: "0.5rem",
				backgroundColor: "var(--ui-brand-bg-solid)",
			}),
		]),
		when(`&:has(> ${META})::after`, raw({ insetBlockStart: "0.25rem" })),
		when(`& > :is(${COPY}) ~ :is(${COPY})`, raw({ marginBlockStart: "0.5rem" })),
		when(`& > :is(${COPY})`, raw({ gridColumn: "1" })),
		/**
		 * Four explicit rows from `lg` let the media span the whole step while the copy fills
		 * the first rows in order and the last row takes any height the media adds.
		 */
		at(
			"lg",
			LIST_CONTAINER,
			when(
				`&:has(> ${MEDIA})`,
				raw({
					gridTemplateColumns: "minmax(0, 5fr) minmax(0, 7fr)",
					gridTemplateRows: "min-content min-content min-content 1fr",
					columnGap: "3rem",
				}),
			),
		),
	];
}

/**
 * One step: a list item that lays out its parts for the list's look. In a numbered list a
 * ringed number disc leads the title and body; in a timeline the copy stacks by the rule
 * with any media under it, or beside it (copy 5fr, media 7fr) from the `lg` container up.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the step's markup.
 * @example
 * <StepList.Item>
 * 	<StepList.Title>Add a monitor</StepList.Title>
 * 	<StepList.Body>Paste the URL.</StepList.Body>
 * </StepList.Item>
 */
StepList.Item = function StepListItem(handle: Handle<StepList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = handle.context.get(StepList) as StepList.Context | undefined;
		let timeline = context?.variant === "timeline";
		return (
			<li
				{...rest}
				data-slot="step-list-item"
				mix={mergeMix(timeline ? timelineStep() : numberedStep(), mix)}
			/>
		);
	};
};

/** Whether the part sits in a timeline list, read from the list's context. */
function inTimeline(handle: Handle<object>): boolean {
	let context = handle.context.get(StepList) as StepList.Context | undefined;
	return context?.variant === "timeline";
}

/**
 * The step's title at the ambient heading depth: a large medium-weight heading in a numbered
 * list, a body-size semibold one in a timeline.
 *
 * @param handle Runtime handle carrying the host heading's props.
 * @returns The render function producing the heading.
 * @example <StepList.Title>Add a monitor</StepList.Title>
 */
StepList.Title = function StepListTitle(handle: Handle<TagProps<"h2">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let resolved = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[resolved];
		return (
			<Tag
				{...rest}
				data-slot="step-list-title"
				data-step-list-part="title"
				data-heading-level={resolved}
				mix={mergeMix(
					[
						m(0),
						balance(),
						fg("neutral.emphasis"),
						inTimeline(handle)
							? [raw({ fontSize: "1rem", lineHeight: "1.5rem" }), weight("semibold")]
							: [text("xl"), weight("medium")],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Supporting copy under the title; `<strong>` fragments in a timeline draw in the heading ink.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the copy.
 * @example <StepList.Body>Paste the URL and pick the regions.</StepList.Body>
 */
StepList.Body = function StepListBody(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="step-list-body"
				data-step-list-part="body"
				mix={mergeMix(
					inTimeline(handle)
						? [
								raw({ fontSize: "1rem", lineHeight: "1.5rem" }),
								pretty(),
								fg("neutral"),
								landingEmphasis(),
							]
						: [text("base"), leading("relaxed"), pretty(), fg("neutral")],
					mix,
				)}
			/>
		);
	};
};

/**
 * A timeline step's line over its title, such as a timestamp, set in small mono; the step's
 * marker moves up to centre on it. A numbered list leaves it out.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line, or nothing in a numbered list.
 * @example <StepList.Meta>14:02 UTC</StepList.Meta>
 */
StepList.Meta = function StepListMeta(handle: Handle<TagProps<"p">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		if (!inTimeline(handle)) return null;
		return (
			<p
				{...rest}
				data-slot="step-list-meta"
				data-step-list-part="meta"
				mix={mergeMix(
					[m(0), font("mono"), text("xs"), raw({ lineHeight: "1rem" }), fg("neutral.muted")],
					mix,
				)}
			/>
		);
	};
};

/**
 * A timeline step's rendered UI: under the copy below the `lg` container, and beside it in
 * the wider column from there up, wherever it is written. A numbered list leaves it out.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the media, or nothing in a numbered list.
 * @example <StepList.Media>{probeCard}</StepList.Media>
 */
StepList.Media = function StepListMedia(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		if (!inTimeline(handle)) return null;
		return (
			<div
				{...rest}
				data-slot="step-list-media"
				data-step-list-part="media"
				mix={mergeMix(
					[
						raw({ order: "1", marginBlockStart: "1rem", minInlineSize: "0" }),
						at(
							"lg",
							LIST_CONTAINER,
							raw({ gridColumn: "2", gridRow: "1 / -1", marginBlockStart: "0" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};
