/**
 * A whole trip on one vertical timeline, as composable parts: days under headings, and within
 * each day a flight, stay, car, activity or note per item, each with its icon on a connecting
 * rail, its time, title, status, detail lines and actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { BedDoubleIcon, CarIcon, PlaneIcon, StickyNoteIcon, TicketIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, pseudoContent, raw, mergeMix } from "@sdxc/u/general";
import {
	container,
	flex,
	gap,
	grid,
	inlineFlex,
	items,
	justify,
	relative,
	vstack,
} from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { after, data, when } from "@sdxc/u/state";
import { leading, tabularNums, text, weight } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import {
	readAmbientLevel,
	resolveHeadingLevel,
	TAG_BY_LEVEL,
} from "../components/heading-scope.js";

/** Container the timeline names, so items lay out by the timeline's width. */
const CONTAINER_NAME = "ui-trip-timeline";

/** Timeline width from which an item's time takes a column before the rail. */
const TIME_COLUMN_WIDTH = "30rem";

/** The side of the round marker each item's icon sits in; the rail runs through its middle. */
const MARKER = "var(--ui-trip-timeline-marker, 2rem)";

/** Space between items, which the rail spans to reach the next marker. */
const ITEM_GAP = "1.25rem";

/** Heading level a day takes where nothing sets one. */
const DEFAULT_LEVEL: HeadingLevel = 3;

/** Kind an item's parts assume when they sit outside a {@link TripTimeline.Item}. */
const DEFAULT_KIND: TripTimeline.Kind = "note";

/** Selects an item's marker among its children, by the marker the item owns. */
const MARKER_PART = "[data-trip-timeline-part='marker']";

/** Selects an item's time among its children. */
const TIME = "[data-trip-timeline-part='time']";

/** Selects a caller's own {@link TripTimeline.ItemIcon} among an item's children. */
const ITEM_ICON = "[data-trip-timeline-part='item-icon']";

/** Selects a body's title among its children. */
const TITLE = "[data-trip-timeline-part='title']";

/** Selects a body's status among its children. */
const STATUS = "[data-trip-timeline-part='status']";

/**
 * Prop types for {@link TripTimeline} and its compound parts.
 */
export namespace TripTimeline {
	/** What an item is, which picks its icon and tone. */
	export type Kind = "flight" | "stay" | "car" | "activity" | "note";

	/** What {@link TripTimeline} shares with its days and items. */
	export interface Context {
		kindLabels?: Partial<Record<Kind, string>>;
		level?: HeadingLevel;
	}

	/** What a {@link TripTimeline.Item} shares with its parts. */
	export interface ItemContext {
		kind: Kind;
	}

	/** Every native `<ol>` attribute, plus the words for each kind and the days' level. */
	export interface Props extends TagProps<"ol"> {
		/**
		 * Hidden words read before an item's title in place of its icon, such as
		 * `{ flight: "Flight", stay: "Stay" }`.
		 */
		kindLabels?: Partial<Record<Kind, string>>;
		/** The heading level of every day; the ambient level, then 3, when left out. */
		level?: HeadingLevel;
	}

	/** Every native `<li>` attribute; holds a day's header and its items. */
	export interface DayProps extends TagProps<"li"> {}

	/** Every native `<div>` attribute; holds the day's heading and detail over a rule. */
	export interface DayHeaderProps extends TagProps<"div"> {}

	/** Every native heading attribute, plus the date it states; the day, such as "Fri 14 Mar". */
	export interface DayHeadingProps extends TagProps<"h3"> {
		/** A machine-readable date for the `<time>` the heading sits in, such as "2026-03-14". */
		date?: string;
	}

	/** Every native `<span>` attribute; muted words after the heading, such as "Day 1". */
	export interface DayDetailProps extends TagProps<"span"> {}

	/** Every native `<ol>` attribute; holds the day's {@link TripTimeline.Item}s on one rail. */
	export interface ItemsProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus what the item is. */
	export interface ItemProps extends TagProps<"li"> {
		kind: Kind;
	}

	/** Every native `<span>` attribute; a glyph in place of the kind's own on the rail. */
	export interface ItemIconProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute, plus the moment; when it happens, such as "08:40". */
	export interface TimeProps extends TagProps<"span"> {
		/** A machine-readable moment for the `<time>` the text sits in. */
		dateTime?: string;
	}

	/** Every native `<div>` attribute; holds the title, status, details and actions. */
	export interface BodyProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute; what the item is, such as "LW 214 Merrow → Vellis". */
	export interface TitleProps extends TagProps<"p"> {}

	/** Every native `<span>` attribute; a status such as a `<Badge>` reading "Confirmed". */
	export interface StatusProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; holds the {@link TripTimeline.Detail} lines. */
	export interface DetailsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute; one line, such as a terminal or a confirmation code. */
	export interface DetailProps extends TagProps<"li"> {}

	/** Every native `<div>` attribute; links or buttons, such as "Add to calendar". */
	export interface ActionsProps extends TagProps<"div"> {}
}

/**
 * The glyph for an item of each kind.
 *
 * @param kind What the item is.
 * @returns A 16px icon for the kind.
 */
function kindIcon(kind: TripTimeline.Kind): RemixNode {
	if (kind === "flight") return <PlaneIcon size={16} />;
	if (kind === "stay") return <BedDoubleIcon size={16} />;
	if (kind === "car") return <CarIcon size={16} />;
	if (kind === "activity") return <TicketIcon size={16} />;
	return <StickyNoteIcon size={16} />;
}

/** The round marker an item's icon sits in, toned by the nearest `data-kind`. */
const ICON_DISC = [
	items("center"),
	justify("center"),
	is(MARKER),
	bs(MARKER),
	rounded("full"),
	bg("neutral.tint"),
	fg("neutral.muted"),
	raw({ boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)" }),
	data("kind", "flight", [
		bg("brand.tint"),
		fg("brand"),
		raw({ boxShadow: "inset 0 0 0 1px var(--ui-brand-border)" }),
	]),
	data("kind", "stay", [
		bg("success.tint"),
		fg("success"),
		raw({ boxShadow: "inset 0 0 0 1px var(--ui-success-border)" }),
	]),
	data("kind", "car", [
		bg("warning.tint"),
		fg("warning.emphasis"),
		raw({ boxShadow: "inset 0 0 0 1px var(--ui-warning-border)" }),
	]),
	data("kind", "activity", [
		bg("danger.tint"),
		fg("danger"),
		raw({ boxShadow: "inset 0 0 0 1px var(--ui-danger-border)" }),
	]),
	when("& > svg", raw({ inlineSize: "1rem", blockSize: "1rem" })),
];

/**
 * Renders the trip as an `<ol>` of {@link TripTimeline.Day}s, sharing the kind words and the
 * days' heading level. Under 30rem each item's time sits over its title; wider, times take a
 * column before the rail so a day reads down like a schedule.
 *
 * @param handle Runtime handle carrying the list's props and sharing kind words and level.
 * @returns The render function producing the timeline's markup.
 * @example
 * <TripTimeline aria-label="Trip to Vellis" kindLabels={{ flight: "Flight" }}>
 * 	<TripTimeline.Day>
 * 		<TripTimeline.DayHeader>
 * 			<TripTimeline.DayHeading date="2026-03-14">Fri 14 Mar</TripTimeline.DayHeading>
 * 		</TripTimeline.DayHeader>
 * 		<TripTimeline.Items>
 * 			<TripTimeline.Item kind="flight">
 * 				<TripTimeline.Time>08:40</TripTimeline.Time>
 * 				<TripTimeline.Body><TripTimeline.Title>LW 214 Merrow → Vellis</TripTimeline.Title></TripTimeline.Body>
 * 			</TripTimeline.Item>
 * 		</TripTimeline.Items>
 * 	</TripTimeline.Day>
 * </TripTimeline>
 */
export function TripTimeline(handle: Handle<TripTimeline.Props, TripTimeline.Context>) {
	return () => {
		let { kindLabels, level, mix, ...rest } = handle.props;
		handle.context.set({ kindLabels, level });

		return (
			<ol
				data-slot="trip-timeline"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						m(0),
						p(0),
						listStyle("none"),
						vstack({ gap: 6 }),
						minIs(0),
						text("sm"),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders one day as a list item stacking its {@link TripTimeline.DayHeader} over its
 * {@link TripTimeline.Items}.
 *
 * @param handle Runtime handle carrying the day's props.
 * @returns The render function producing the day's list item.
 * @example
 * <TripTimeline.Day>…</TripTimeline.Day>
 */
TripTimeline.Day = function TripTimelineDay(handle: Handle<TripTimeline.DayProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="trip-timeline-day"
				{...rest}
				mix={mergeMix([vstack({ gap: 3 }), minIs(0)], mix)}
			/>
		);
	};
};

/**
 * Renders the day's header over a rule: the {@link TripTimeline.DayHeading} with any
 * {@link TripTimeline.DayDetail} beside it on one baseline.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header's markup.
 * @example
 * <TripTimeline.DayHeader>
 * 	<TripTimeline.DayHeading>Sat 15 Mar</TripTimeline.DayHeading>
 * 	<TripTimeline.DayDetail>Day 2 · Vellis</TripTimeline.DayDetail>
 * </TripTimeline.DayHeader>
 */
TripTimeline.DayHeader = function TripTimelineDayHeader(
	handle: Handle<TripTimeline.DayHeaderProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="trip-timeline-day-header"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("baseline"),
						raw({ flexWrap: "wrap", columnGap: "0.5rem" }),
						p(0),
						raw({ paddingBlockEnd: "0.5rem" }),
						raw({ borderBlockEnd: "1px solid var(--ui-neutral-border)" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the day as a heading at the timeline's level, the ambient level, then 3, with its
 * text in a `<time>` when `date` is set.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading's markup.
 * @example
 * <TripTimeline.DayHeading date="2026-03-14">Fri 14 Mar</TripTimeline.DayHeading>
 */
TripTimeline.DayHeading = function TripTimelineDayHeading(
	handle: Handle<TripTimeline.DayHeadingProps>,
) {
	return () => {
		let { date, children, mix, ...rest } = handle.props;
		let timeline = handle.context.get(TripTimeline) as TripTimeline.Context | undefined;
		let Heading =
			TAG_BY_LEVEL[
				resolveHeadingLevel(handle, timeline?.level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL)
			];
		return (
			<Heading
				data-slot="trip-timeline-day-heading"
				{...rest}
				mix={mergeMix([m(0), text("base"), weight("semibold"), fg("neutral.emphasis")], mix)}
			>
				{date === undefined ? children : <time dateTime={date}>{children}</time>}
			</Heading>
		);
	};
};

/**
 * Renders muted words after the day's heading, such as "Day 1 · Merrow".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <TripTimeline.DayDetail>Day 1 · Merrow</TripTimeline.DayDetail>
 */
TripTimeline.DayDetail = function TripTimelineDayDetail(
	handle: Handle<TripTimeline.DayDetailProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="trip-timeline-day-detail"
				{...rest}
				mix={mergeMix([text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders a day's items as an ordered list on one rail.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <TripTimeline.Items><TripTimeline.Item kind="stay">…</TripTimeline.Item></TripTimeline.Items>
 */
TripTimeline.Items = function TripTimelineItems(handle: Handle<TripTimeline.ItemsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="trip-timeline-items"
				{...rest}
				mix={mergeMix(
					[m(0), p(0), listStyle("none"), vstack({ gap: 0 }), raw({ rowGap: ITEM_GAP })],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one booked item: a round marker with the kind's icon on the rail, which runs on to
 * the next item's marker, then the {@link TripTimeline.Time} and {@link TripTimeline.Body} it is
 * given; without a time, its marker and body keep their columns. The marker takes the kind's
 * tone, and a {@link TripTimeline.ItemIcon} replaces its icon.
 *
 * @param handle Runtime handle carrying the item's props and providing its kind to the parts.
 * @returns The render function producing the item's list item.
 * @example
 * <TripTimeline.Item kind="car">
 * 	<TripTimeline.Time>11:30</TripTimeline.Time>
 * 	<TripTimeline.Body><TripTimeline.Title>Pick up at Tallow Rent</TripTimeline.Title></TripTimeline.Body>
 * </TripTimeline.Item>
 */
TripTimeline.Item = function TripTimelineItem(
	handle: Handle<TripTimeline.ItemProps, TripTimeline.ItemContext>,
) {
	return () => {
		let { kind, children, mix, ...rest } = handle.props;
		handle.context.set({ kind });

		return (
			<li
				data-slot="trip-timeline-item"
				data-kind={kind}
				{...rest}
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: `${MARKER} minmax(0, 1fr)`,
							gridTemplateAreas: '"marker time" "marker body"',
							columnGap: "0.75rem",
							alignItems: "start",
							[`&:last-child > ${MARKER_PART}::after`]: { display: "none" },
							[`@container ${CONTAINER_NAME} (width < ${TIME_COLUMN_WIDTH})`]: {
								[`&:not(:has(> ${TIME}))`]: { gridTemplateAreas: '"marker body"' },
							},
						}),
						at(
							TIME_COLUMN_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: `5.5rem ${MARKER} minmax(0, 1fr)`,
								gridTemplateAreas: '"time marker body"',
							}),
						),
					],
					mix,
				)}
			>
				<span
					data-slot="trip-timeline-marker"
					data-trip-timeline-part="marker"
					mix={[
						relative(),
						raw({ gridArea: "marker", alignSelf: "stretch" }),
						after([
							pseudoContent('""'),
							raw({
								position: "absolute",
								insetBlockStart: `calc(${MARKER} + 0.25rem)`,
								insetBlockEnd: `calc(-1 * ${ITEM_GAP} + 0.25rem)`,
								insetInlineStart: "calc(50% - 1px)",
								inlineSize: "2px",
								borderRadius: "1px",
							}),
							bg("neutral.border"),
						]),
					]}
				>
					<span
						data-slot="trip-timeline-icon"
						aria-hidden="true"
						data-kind={kind}
						mix={[
							...ICON_DISC,
							raw({
								display: "inline-flex",
								[`[data-kind]:has(> ${ITEM_ICON}) > ${MARKER_PART} > &`]: { visibility: "hidden" },
							}),
						]}
					>
						{kindIcon(kind)}
					</span>
				</span>
				{children}
			</li>
		);
	};
};

/**
 * Renders a glyph in place of the item kind's own, in the same toned disc on the rail.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the glyph's markup.
 * @example
 * <TripTimeline.ItemIcon><UtensilsIcon size={16} /></TripTimeline.ItemIcon>
 */
TripTimeline.ItemIcon = function TripTimelineItemIcon(handle: Handle<TripTimeline.ItemIconProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let item = handle.context.get(TripTimeline.Item) as TripTimeline.ItemContext | undefined;
		return (
			<span
				data-slot="trip-timeline-item-icon"
				aria-hidden="true"
				data-kind={item?.kind ?? DEFAULT_KIND}
				{...rest}
				data-trip-timeline-part="item-icon"
				mix={mergeMix([inlineFlex(), ...ICON_DISC, raw({ gridArea: "marker", zIndex: 1 })], mix)}
			/>
		);
	};
};

/**
 * Renders when the item happens in small muted tabular figures, inside a `<time>` when
 * `dateTime` is set: over the title when narrow, in a column before the rail when wide.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the time's markup.
 * @example
 * <TripTimeline.Time dateTime="2026-03-14T08:40">08:40</TripTimeline.Time>
 */
TripTimeline.Time = function TripTimelineTime(handle: Handle<TripTimeline.TimeProps>) {
	return () => {
		let { dateTime, children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="trip-timeline-time"
				{...rest}
				data-trip-timeline-part="time"
				mix={mergeMix(
					[
						raw({ gridArea: "time" }),
						text("xs"),
						weight("medium"),
						fg("neutral.muted"),
						tabularNums(),
						at(TIME_COLUMN_WIDTH, CONTAINER_NAME, [
							text("sm"),
							raw({ textAlign: "end", lineHeight: MARKER }),
						]),
					],
					mix,
				)}
			>
				{dateTime === undefined ? children : <time dateTime={dateTime}>{children}</time>}
			</span>
		);
	};
};

/**
 * Renders what the item is: the {@link TripTimeline.Title} and {@link TripTimeline.Status}
 * share a line, wrapping when narrow, and every other part takes a full line under them.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the body's markup.
 * @example
 * <TripTimeline.Body>
 * 	<TripTimeline.Title>Check in at Hotel Saltmarsh</TripTimeline.Title>
 * 	<TripTimeline.Status><Badge>Confirmed</Badge></TripTimeline.Status>
 * </TripTimeline.Body>
 */
TripTimeline.Body = function TripTimelineBody(handle: Handle<TripTimeline.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="trip-timeline-body"
				{...rest}
				mix={mergeMix(
					[
						raw({
							gridArea: "body",
							display: "flex",
							flexWrap: "wrap",
							alignItems: "start",
							justifyContent: "space-between",
							columnGap: "0.5rem",
							rowGap: "0.375rem",
							"& > *": { flex: "1 1 100%" },
							[`& > ${TITLE}`]: { flex: "1 1 12rem" },
							[`& > ${STATUS}`]: { flex: "0 0 auto" },
						}),
						minIs(0),
						at(TIME_COLUMN_WIDTH, CONTAINER_NAME, raw({ paddingBlockStart: "0.3125rem" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the item is in bold, led by the timeline's words for the item's kind so a
 * screen reader hears "Flight: LW 214" in place of the icon.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the title's markup.
 * @example
 * <TripTimeline.Title>LW 214 Merrow → Vellis</TripTimeline.Title>
 */
TripTimeline.Title = function TripTimelineTitle(handle: Handle<TripTimeline.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let timeline = handle.context.get(TripTimeline) as TripTimeline.Context | undefined;
		let item = handle.context.get(TripTimeline.Item) as TripTimeline.ItemContext | undefined;
		let kindLabel = item === undefined ? undefined : timeline?.kindLabels?.[item.kind];
		return (
			<p
				data-slot="trip-timeline-title"
				{...rest}
				data-trip-timeline-part="title"
				mix={mergeMix(
					[m(0), minIs(0), weight("semibold"), leading(1.35), fg("neutral.emphasis")],
					mix,
				)}
			>
				{kindLabel === undefined ? null : <span mix={[visuallyHidden()]}>{`${kindLabel}: `}</span>}
				{children}
			</p>
		);
	};
};

/**
 * Renders a status at the title's end, such as a `<Badge>` reading "Confirmed".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the status's markup.
 * @example
 * <TripTimeline.Status><Badge>Confirmed</Badge></TripTimeline.Status>
 */
TripTimeline.Status = function TripTimelineStatus(handle: Handle<TripTimeline.StatusProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="trip-timeline-status"
				{...rest}
				data-trip-timeline-part="status"
				mix={mergeMix([inlineFlex()], mix)}
			/>
		);
	};
};

/**
 * Renders lines under the title in small muted type, one {@link TripTimeline.Detail} each.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <TripTimeline.Details><TripTimeline.Detail>Terminal 1</TripTimeline.Detail></TripTimeline.Details>
 */
TripTimeline.Details = function TripTimelineDetails(handle: Handle<TripTimeline.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="trip-timeline-details"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle("none"),
						vstack({ gap: 0.5 }),
						text("xs"),
						fg("neutral.muted"),
						leading(1.45),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one detail line, breaking long codes or addresses to fit.
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the line's markup.
 * @example
 * <TripTimeline.Detail>Ref. TR-58213</TripTimeline.Detail>
 */
TripTimeline.Detail = function TripTimelineDetail(handle: Handle<TripTimeline.DetailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="trip-timeline-detail"
				{...rest}
				mix={mergeMix([raw({ overflowWrap: "anywhere" })], mix)}
			/>
		);
	};
};

/**
 * Renders links or buttons under the item in small type, such as "Add to calendar".
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the actions' markup.
 * @example
 * <TripTimeline.Actions><a href="/trip.ics">Add to calendar</a></TripTimeline.Actions>
 */
TripTimeline.Actions = function TripTimelineActions(handle: Handle<TripTimeline.ActionsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="trip-timeline-actions"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						raw({ flexWrap: "wrap" }),
						gap(3),
						text("xs"),
						raw({ marginBlockStart: "0.25rem" }),
					],
					mix,
				)}
			/>
		);
	};
};
