/**
 * A journey of one or more legs as composable parts: a header with the title, airline and
 * totals, a route over the whole trip, then a native `<details>` whose toggle lists every leg
 * with the layovers between them. It opens and closes with no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ChevronDownIcon, ClockIcon, CircleAlertIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, listStyle, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { m, minIs, p, pi } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, tabularNums, text, truncate, weight } from "@sdxc/u/typography";

/** Container the journey names, so its legs measure the journey rather than the page. */
const CONTAINER_NAME = "ui-flight-itinerary";

/** Tone a layover takes when `tone` is left out. */
const DEFAULT_LAYOVER_TONE: FlightItinerary.LayoverTone = "default";

/** Selects the toggle's chevron, by the marker the toggle owns. */
const CHEVRON = "[data-flight-itinerary-part='chevron']";

/** Selects a caller's own {@link FlightItinerary.LayoverIcon} among the layover's children. */
const LAYOVER_ICON = "[data-flight-itinerary-part='layover-icon']";

/** Places a layover glyph in the first column, beside every line of words. */
const GLYPH = raw({
	display: "inline-flex",
	gridColumn: "1",
	gridRow: "1 / span 2",
	marginBlockStart: "0.0625rem",
});

/**
 * Prop types for {@link FlightItinerary} and its compound parts.
 */
export namespace FlightItinerary {
	/** `"warning"` flags a connection worth a second look: a short one, an overnight one. */
	export type LayoverTone = "default" | "warning";

	/** Every native `<section>` attribute; holds the header, a `FlightRoute` and the details. */
	export interface Props extends TagProps<"section"> {}

	/** Every native `<div>` attribute; holds the title, airline and totals on one line. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; what the journey is, such as "Outbound · Fri 14 Mar". */
	export interface TitleProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; who flies it, such as "Larkwing Air". */
	export interface AirlineProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the stop count and whole duration, such as "1 stop · 9h 40m". */
	export interface TotalsProps extends TagProps<"span"> {}

	/** Every native `<details>` attribute, `open` included; holds the toggle and the legs. */
	export interface DetailsProps extends TagProps<"details"> {}

	/** Every native `<summary>` attribute; the words on the toggle, such as "Flight details". */
	export interface ToggleProps extends TagProps<"summary"> {}

	/** Every native `<ol>` attribute; the segments and layovers, in order. */
	export interface LegsProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute; holds one leg's `FlightSegment`. */
	export interface SegmentProps extends TagProps<"li"> {}

	/** Every native `<li>` attribute, plus the connection's tone; its children are the words. */
	export interface LayoverProps extends TagProps<"li"> {
		/** @default "default" */
		tone?: LayoverTone;
	}

	/** Every native `<span>` attribute; a glyph in place of the tone's clock or alert. */
	export interface LayoverIconProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; a second line, such as "Overnight · change terminals". */
	export interface LayoverNoteProps extends TagProps<"span"> {}
}

/**
 * Renders the journey as a `<section>` stacking the parts it is given, usually a
 * {@link FlightItinerary.Header}, a `FlightRoute` over the whole trip and a
 * {@link FlightItinerary.Details} holding the legs.
 *
 * @param handle Runtime handle carrying the journey's props.
 * @returns The render function producing the journey's markup.
 * @example
 * <FlightItinerary>
 * 	<FlightItinerary.Header>
 * 		<FlightItinerary.Title>Outbound · Fri 14 Mar</FlightItinerary.Title>
 * 		<FlightItinerary.Totals>1 stop · 9h 40m</FlightItinerary.Totals>
 * 	</FlightItinerary.Header>
 * 	<FlightRoute>…</FlightRoute>
 * 	<FlightItinerary.Details>
 * 		<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
 * 		<FlightItinerary.Legs>
 * 			<FlightItinerary.Segment><FlightSegment>…</FlightSegment></FlightItinerary.Segment>
 * 			<FlightItinerary.Layover>1h 35m layover in VLS Vellis</FlightItinerary.Layover>
 * 		</FlightItinerary.Legs>
 * 	</FlightItinerary.Details>
 * </FlightItinerary>
 */
export function FlightItinerary(handle: Handle<FlightItinerary.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<section
				data-slot="flight-itinerary"
				{...rest}
				mix={mergeMix(
					[container(CONTAINER_NAME, "inline-size"), vstack({ gap: 3 }), minIs(0), text("sm")],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders the journey's summary line: its children, usually a {@link FlightItinerary.Title},
 * {@link FlightItinerary.Airline} and {@link FlightItinerary.Totals}, sharing one line and
 * wrapping when they run out of room.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header's markup.
 * @example
 * <FlightItinerary.Header>
 * 	<FlightItinerary.Title>Return · Sun 23 Mar</FlightItinerary.Title>
 * </FlightItinerary.Header>
 */
FlightItinerary.Header = function FlightItineraryHeader(
	handle: Handle<FlightItinerary.HeaderProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-itinerary-header"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("baseline"),
						raw({ flexWrap: "wrap", columnGap: "0.75rem", rowGap: "0.125rem" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders what the journey is in bold, taking what is left of the header line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title's markup.
 * @example
 * <FlightItinerary.Title>Outbound · Fri 14 Mar</FlightItinerary.Title>
 */
FlightItinerary.Title = function FlightItineraryTitle(handle: Handle<FlightItinerary.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-itinerary-title"
				{...rest}
				mix={mergeMix([weight("semibold"), fg("neutral.emphasis"), raw({ flex: "1 1 auto" })], mix)}
			/>
		);
	};
};

/**
 * Renders who flies the journey in muted type on one truncated line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the airline's markup.
 * @example
 * <FlightItinerary.Airline>Larkwing Air, Fenwick Connect</FlightItinerary.Airline>
 */
FlightItinerary.Airline = function FlightItineraryAirline(
	handle: Handle<FlightItinerary.AirlineProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-itinerary-airline"
				{...rest}
				mix={mergeMix([fg("neutral.muted"), truncate(), raw({ flex: "1 1 auto" })], mix)}
			/>
		);
	};
};

/**
 * Renders the stop count and the whole duration, layovers included, in small muted tabular
 * figures that never wrap.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the totals' markup.
 * @example
 * <FlightItinerary.Totals>1 stop · 9h 40m</FlightItinerary.Totals>
 */
FlightItinerary.Totals = function FlightItineraryTotals(
	handle: Handle<FlightItinerary.TotalsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-itinerary-totals"
				{...rest}
				mix={mergeMix(
					[text("xs"), fg("neutral.muted"), tabularNums(), raw({ whiteSpace: "nowrap" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the disclosure as a native `<details>`, so the legs open and close with no script;
 * pass `open` to start with every leg showing.
 *
 * @param handle Runtime handle carrying the disclosure's props.
 * @returns The render function producing the disclosure's markup.
 * @example
 * <FlightItinerary.Details open>
 * 	<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
 * 	<FlightItinerary.Legs>…</FlightItinerary.Legs>
 * </FlightItinerary.Details>
 */
FlightItinerary.Details = function FlightItineraryDetails(
	handle: Handle<FlightItinerary.DetailsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<details
				data-slot="flight-itinerary-details"
				{...rest}
				mix={mergeMix([when(`&[open] ${CHEVRON}`, raw({ rotate: "180deg" }))], mix)}
			/>
		);
	};
};

/**
 * Renders the disclosure's `<summary>` as a brand-coloured text button with a chevron that
 * turns over when the legs show; its children are the toggle's accessible name.
 *
 * @param handle Runtime handle carrying the summary's props.
 * @returns The render function producing the toggle's markup.
 * @example
 * <FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
 */
FlightItinerary.Toggle = function FlightItineraryToggle(
	handle: Handle<FlightItinerary.ToggleProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="flight-itinerary-summary"
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						gap(1),
						listStyle("none"),
						raw({ "&::-webkit-details-marker": { display: "none" } }),
						cursor("pointer"),
						rounded("sm"),
						text("xs"),
						weight("medium"),
						fg("brand"),
						hover(raw({ textDecoration: "underline" })),
						focusVisible(outline({ color: "brand.ring", width: 2, offset: 2 })),
					],
					mix,
				)}
			>
				{children}
				<span
					data-slot="flight-itinerary-chevron"
					data-flight-itinerary-part="chevron"
					aria-hidden="true"
					mix={[inlineFlex(), motionSafe(raw({ transition: "rotate 150ms ease" }))]}
				>
					<ChevronDownIcon size={14} />
				</span>
			</summary>
		);
	};
};

/**
 * Renders the legs as an ordered list of {@link FlightItinerary.Segment} and
 * {@link FlightItinerary.Layover} items under a rule.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <FlightItinerary.Legs>
 * 	<FlightItinerary.Segment><FlightSegment>…</FlightSegment></FlightItinerary.Segment>
 * </FlightItinerary.Legs>
 */
FlightItinerary.Legs = function FlightItineraryLegs(handle: Handle<FlightItinerary.LegsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="flight-itinerary-legs"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle("none"),
						vstack({ gap: 3 }),
						raw({ marginBlockStart: "1rem", paddingBlockStart: "1rem" }),
						border({ color: "neutral.border", width: 0 }),
						raw({ borderBlockStartWidth: "1px", borderBlockStartStyle: "solid" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one leg of the journey as a list item holding its `FlightSegment`.
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the leg's list item.
 * @example
 * <FlightItinerary.Segment><FlightSegment>…</FlightSegment></FlightItinerary.Segment>
 */
FlightItinerary.Segment = function FlightItinerarySegment(
	handle: Handle<FlightItinerary.SegmentProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <li data-slot="flight-itinerary-segment" {...rest} mix={mergeMix([], mix)} />;
	};
};

/**
 * Renders the connection between two legs as a tinted row: the tone's glyph, then its children
 * as the words, with any {@link FlightItinerary.LayoverNote} on a line under them. A `"warning"`
 * layover takes the warning tone and an alert glyph, so a tight change stands out by shape too.
 *
 * @param handle Runtime handle carrying the layover's props.
 * @returns The render function producing the layover's list item.
 * @example
 * <FlightItinerary.Layover tone="warning">
 * 	10h 05m layover in VLS Vellis
 * 	<FlightItinerary.LayoverNote>Overnight · change terminals</FlightItinerary.LayoverNote>
 * </FlightItinerary.Layover>
 */
FlightItinerary.Layover = function FlightItineraryLayover(
	handle: Handle<FlightItinerary.LayoverProps>,
) {
	return () => {
		let { tone = DEFAULT_LAYOVER_TONE, children, mix, ...rest } = handle.props;
		let warning = tone === "warning";

		return (
			<li
				data-slot="flight-itinerary-layover"
				data-tone={tone}
				{...rest}
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "auto minmax(0, 1fr)",
							columnGap: "0.5rem",
							rowGap: "0.125rem",
							alignItems: "start",
						}),
						pi(3),
						raw({ paddingBlock: "0.5rem" }),
						rounded("md"),
						text("xs"),
						leading(1.4),
						weight("medium"),
						warning
							? [
									bg("warning.tint"),
									fg("warning.emphasis"),
									border({ color: "warning.border", width: 1 }),
								]
							: [
									bg("neutral.tint"),
									fg("neutral.muted"),
									border({ color: "transparent", width: 1 }),
								],
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					data-flight-itinerary-part="tone-icon"
					mix={[
						raw({
							display: "inline-flex",
							gridColumn: "1",
							gridRow: "1 / span 2",
							marginBlockStart: "0.0625rem",
							[`[data-tone]:has(> ${LAYOVER_ICON}) > &`]: { display: "none" },
						}),
					]}
				>
					{warning ? <CircleAlertIcon size={16} /> : <ClockIcon size={16} />}
				</span>
				{children}
			</li>
		);
	};
};

/**
 * Renders a glyph in place of the layover's own clock or alert, in the same column; write it
 * anywhere inside a {@link FlightItinerary.Layover}.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the glyph's markup.
 * @example
 * <FlightItinerary.LayoverIcon><MoonIcon size={16} /></FlightItinerary.LayoverIcon>
 */
FlightItinerary.LayoverIcon = function FlightItineraryLayoverIcon(
	handle: Handle<FlightItinerary.LayoverIconProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-itinerary-layover-icon"
				aria-hidden="true"
				{...rest}
				data-flight-itinerary-part="layover-icon"
				mix={mergeMix([GLYPH], mix)}
			/>
		);
	};
};

/**
 * Renders a second line under a layover's words in regular weight, such as "Overnight ·
 * change terminals".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the note's markup.
 * @example
 * <FlightItinerary.LayoverNote>Short connection</FlightItinerary.LayoverNote>
 */
FlightItinerary.LayoverNote = function FlightItineraryLayoverNote(
	handle: Handle<FlightItinerary.LayoverNoteProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-itinerary-layover-note"
				{...rest}
				mix={mergeMix([raw({ gridColumn: "2" }), weight("normal")], mix)}
			/>
		);
	};
};
