/**
 * One flight leg as composable parts: a {@link FlightRoute} with departure and arrival either side
 * of a track carrying the duration, a dot per stop and a plane glyph, and a {@link FlightSegment}
 * that sets the airline's mark, name and number beside or over it once its container is wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { PlaneIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, inlineFlex, items, justify, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bs, is, m, minIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, tabularNums, text, truncate, weight } from "@sdxc/u/typography";

/** Container a segment names, so its layout follows the space it sits in. */
const CONTAINER_NAME = "ui-flight-segment";

/** Segment width from which the airline moves into a column before the route. */
const SIDE_BY_SIDE_WIDTH = "34rem";

/** Stops a path counts when `stops` is left out: a nonstop flight. */
const DEFAULT_STOPS = 0;

/** Selects a route's ends among its children, by the marker the route owns. */
const END = "[data-flight-route-part='end']";

/** Selects a route's middle column among its children. */
const PATH = "[data-flight-route-part='path']";

/** Selects a segment's carrier among the body's children. */
const CARRIER = "[data-flight-segment-part='carrier']";

/** Selects a carrier's mark among its children. */
const MARK = "[data-flight-segment-part='mark']";

/** Selects a carrier's flight number among its children. */
const NUMBER = "[data-flight-segment-part='number']";

/**
 * Prop types for {@link FlightRoute} and its compound parts.
 */
export namespace FlightRoute {
	/** What a {@link FlightRoute.Path} shares with its track and stops label. */
	export interface PathContext {
		stops: number;
	}

	/** Every native `<div>` attribute; holds two ends and the path between them. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<div>` attribute, plus the hidden words read before it. */
	export interface EndProps extends TagProps<"div"> {
		/** Read before the time for a screen reader, such as "Departs" or "Arrives". */
		label?: string;
	}

	/** Every native `<span>` attribute, plus the moment the time stands for. */
	export interface TimeProps extends TagProps<"span"> {
		/** A machine-readable moment for the `<time>` the text sits in, such as "2026-03-14T08:40". */
		dateTime?: string;
	}

	/** Every native `<sup>` attribute, plus what the badge means. */
	export interface DayOffsetProps extends TagProps<"sup"> {
		/** Read in place of the badge, such as "arrives the next day". */
		label?: string;
	}

	/** Every native `<span>` attribute; holds the airport code and the city after it. */
	export interface PlaceProps extends TagProps<"span"> {}

	/** Every native `<abbr>` attribute; the airport code, such as "MRW". */
	export interface CodeProps extends TagProps<"abbr"> {}

	/** Every native `<div>` attribute, plus how many stops the path makes. */
	export interface PathProps extends TagProps<"div"> {
		/**
		 * How many stops the track draws as dots and the stops label is toned by.
		 *
		 * @default 0
		 */
		stops?: number;
	}

	/** Every native `<span>` attribute, plus the hidden words read before it. */
	export interface DurationProps extends TagProps<"span"> {
		/** Read before the duration for a screen reader, such as "Flight time". */
		label?: string;
	}

	/** Every native `<span>` attribute, plus the stop count when it differs from the path's. */
	export interface TrackProps extends Omit<TagProps<"span">, "children"> {
		/** @default the enclosing path's `stops` */
		stops?: number;
	}

	/** Every native `<span>` attribute; what the stops amount to, such as "1 stop · VLS". */
	export interface StopsProps extends TagProps<"span"> {}
}

/**
 * Prop types for {@link FlightSegment} and its compound parts.
 */
export namespace FlightSegment {
	/** Every native `<div>` attribute; holds the carrier, a {@link FlightRoute} and the meta line. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds the mark, the airline and the flight number. */
	export interface CarrierProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; the airline's mark, such as a small SVG or `<img>`. */
	export interface MarkProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the airline's name, such as "Larkwing Air". */
	export interface AirlineProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the flight number, such as "LW 214". */
	export interface NumberProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; holds the {@link FlightSegment.MetaItem}s. */
	export interface MetaProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute; one fact, such as the aircraft or the cabin. */
	export interface MetaItemProps extends TagProps<"li"> {}
}

/**
 * Renders the route on one line: the first {@link FlightRoute.End} at the start, a later one at
 * the end, and a {@link FlightRoute.Path} between them. It never wraps, so it doubles as the
 * compact summary of a whole journey in a results row.
 *
 * @param handle Runtime handle carrying the route's props.
 * @returns The render function producing the route's markup.
 * @example
 * <FlightRoute>
 * 	<FlightRoute.End label="Departs">
 * 		<FlightRoute.Time>08:40</FlightRoute.Time>
 * 		<FlightRoute.Place><FlightRoute.Code>MRW</FlightRoute.Code>Merrow</FlightRoute.Place>
 * 	</FlightRoute.End>
 * 	<FlightRoute.Path stops={1}>
 * 		<FlightRoute.Duration>19h 25m</FlightRoute.Duration>
 * 		<FlightRoute.Track />
 * 		<FlightRoute.Stops>1 stop · VLS</FlightRoute.Stops>
 * 	</FlightRoute.Path>
 * 	<FlightRoute.End label="Arrives">
 * 		<FlightRoute.Time>06:05<FlightRoute.DayOffset label="next day">+1</FlightRoute.DayOffset></FlightRoute.Time>
 * 		<FlightRoute.Place><FlightRoute.Code>OSK</FlightRoute.Code>Oskarn</FlightRoute.Place>
 * 	</FlightRoute.End>
 * </FlightRoute>
 */
export function FlightRoute(handle: Handle<FlightRoute.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				data-slot="flight-route"
				{...rest}
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "auto minmax(3.5rem, 1fr) auto",
							columnGap: "0.75rem",
							alignItems: "center",
							[`& > ${END} ~ ${END}`]: { textAlign: "end" },
							[`&:not(:has(> ${PATH}))`]: { gridTemplateColumns: "auto minmax(0, 1fr)" },
						}),
						minIs(0),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders one end of the route: its children, usually a {@link FlightRoute.Time} over a
 * {@link FlightRoute.Place}, led by `label` for a screen reader. An end written after another
 * one hugs the route's far edge.
 *
 * @param handle Runtime handle carrying the end's props.
 * @returns The render function producing the end's markup.
 * @example
 * <FlightRoute.End label="Departs">
 * 	<FlightRoute.Time dateTime="2026-03-14T08:40">08:40</FlightRoute.Time>
 * 	<FlightRoute.Place><FlightRoute.Code>MRW</FlightRoute.Code>Merrow</FlightRoute.Place>
 * </FlightRoute.End>
 */
FlightRoute.End = function FlightRouteEnd(handle: Handle<FlightRoute.EndProps>) {
	return () => {
		let { label, children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-route-end"
				{...rest}
				data-flight-route-part="end"
				mix={mergeMix([vstack({ gap: 0.5 }), minIs(0)], mix)}
			>
				{label === undefined ? null : <span mix={[visuallyHidden()]}>{`${label} `}</span>}
				{children}
			</div>
		);
	};
};

/**
 * Renders the local time large in tabular figures, inside a `<time>` when `dateTime` is set.
 * Write a {@link FlightRoute.DayOffset} after the text for a later-day landing.
 *
 * @param handle Runtime handle carrying the time's props.
 * @returns The render function producing the time's markup.
 * @example
 * <FlightRoute.Time dateTime="2026-03-15T06:05">06:05</FlightRoute.Time>
 */
FlightRoute.Time = function FlightRouteTime(handle: Handle<FlightRoute.TimeProps>) {
	return () => {
		let { dateTime, children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-route-time"
				{...rest}
				mix={mergeMix(
					[
						text("lg"),
						weight("semibold"),
						leading(1.1),
						tabularNums(),
						fg("neutral.emphasis"),
						raw({ whiteSpace: "nowrap" }),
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
 * Renders the badge after an arrival time that lands on a later day, such as "+1". With a
 * `label` the badge is hidden from assistive technology, which hears the label in its place.
 *
 * @param handle Runtime handle carrying the badge's props.
 * @returns The render function producing the badge's markup.
 * @example
 * <FlightRoute.DayOffset label="arrives the next day">+1</FlightRoute.DayOffset>
 */
FlightRoute.DayOffset = function FlightRouteDayOffset(handle: Handle<FlightRoute.DayOffsetProps>) {
	return () => {
		let { label, children, mix, ...rest } = handle.props;
		return (
			<sup
				data-slot="flight-route-day-offset"
				{...rest}
				mix={mergeMix(
					[
						text("xs"),
						weight("semibold"),
						fg("warning.emphasis"),
						raw({ marginInlineStart: "0.125rem", verticalAlign: "super" }),
					],
					mix,
				)}
			>
				{label === undefined ? children : <span aria-hidden="true">{children}</span>}
				{label === undefined ? null : <span mix={[visuallyHidden()]}>{` ${label}`}</span>}
			</sup>
		);
	};
};

/**
 * Renders where an end is, in small muted type on one truncated line: a
 * {@link FlightRoute.Code} and the city after it.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the place's markup.
 * @example
 * <FlightRoute.Place><FlightRoute.Code>MRW</FlightRoute.Code>Merrow</FlightRoute.Place>
 */
FlightRoute.Place = function FlightRoutePlace(handle: Handle<FlightRoute.PlaceProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-route-place"
				{...rest}
				mix={mergeMix([text("sm"), fg("neutral.muted"), truncate()], mix)}
			/>
		);
	};
};

/**
 * Renders the airport code in bold, a word's space ahead of the city that follows it.
 *
 * @param handle Runtime handle carrying the abbreviation's props.
 * @returns The render function producing the code's markup.
 * @example
 * <FlightRoute.Code title="Merrow International">MRW</FlightRoute.Code>
 */
FlightRoute.Code = function FlightRouteCode(handle: Handle<FlightRoute.CodeProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<abbr
				data-slot="flight-route-code"
				{...rest}
				mix={mergeMix(
					[
						weight("semibold"),
						fg("neutral.emphasis"),
						raw({ textDecoration: "none", marginInlineEnd: "0.25em" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the middle of the route: a column of its children, usually a
 * {@link FlightRoute.Duration}, a {@link FlightRoute.Track} and a {@link FlightRoute.Stops},
 * sharing the stop count with the track and the label.
 *
 * @param handle Runtime handle carrying the path's props.
 * @returns The render function producing the path's markup.
 * @example
 * <FlightRoute.Path stops={0}>
 * 	<FlightRoute.Duration>2h 15m</FlightRoute.Duration>
 * 	<FlightRoute.Track />
 * 	<FlightRoute.Stops>Nonstop</FlightRoute.Stops>
 * </FlightRoute.Path>
 */
FlightRoute.Path = function FlightRoutePath(
	handle: Handle<FlightRoute.PathProps, FlightRoute.PathContext>,
) {
	return () => {
		let { stops = DEFAULT_STOPS, mix, ...rest } = handle.props;
		handle.context.set({ stops });
		return (
			<div
				data-slot="flight-route-path"
				data-stops={stops}
				{...rest}
				data-flight-route-part="path"
				mix={mergeMix([vstack({ gap: 1 }), minIs(0), text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Renders the time in the air or the whole journey, centred over the track, led by `label`
 * for a screen reader.
 *
 * @param handle Runtime handle carrying the duration's props.
 * @returns The render function producing the duration's markup.
 * @example
 * <FlightRoute.Duration label="Flight time">2h 15m</FlightRoute.Duration>
 */
FlightRoute.Duration = function FlightRouteDuration(handle: Handle<FlightRoute.DurationProps>) {
	return () => {
		let { label, children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-route-duration"
				{...rest}
				mix={mergeMix([raw({ textAlign: "center" }), tabularNums(), truncate()], mix)}
			>
				{label === undefined ? null : <span mix={[visuallyHidden()]}>{`${label} `}</span>}
				{children}
			</span>
		);
	};
};

/**
 * Renders the drawn line between the two ends: an origin ring, a hairline broken by a dot per
 * stop, and the plane at the destination edge, mirrored for right-to-left reading. It is
 * decoration; the {@link FlightRoute.Stops} label carries the words.
 *
 * @param handle Runtime handle carrying the track's props.
 * @returns The render function producing the track's markup.
 * @example
 * <FlightRoute.Track />
 */
FlightRoute.Track = function FlightRouteTrack(handle: Handle<FlightRoute.TrackProps>) {
	return () => {
		let { stops, mix, ...rest } = handle.props;
		let path = handle.context.get(FlightRoute.Path) as FlightRoute.PathContext | undefined;
		let count = Math.max(0, Math.floor(stops ?? path?.stops ?? DEFAULT_STOPS));
		let pieces: RemixNode[] = [<TrackLine />];
		for (let index = 0; index < count; index++) {
			pieces.push(<TrackDot kind="stop" />, <TrackLine />);
		}

		return (
			<span
				data-slot="flight-route-track"
				data-stops={count}
				aria-hidden="true"
				{...rest}
				mix={mergeMix([flex(), items("center"), gap(1), fg("neutral.muted")], mix)}
			>
				<TrackDot kind="origin" />
				{pieces}
				<span
					mix={[
						inlineFlex(),
						raw({ flexShrink: 0, rotate: "45deg" }),
						when("&:dir(rtl)", raw({ scale: "-1 1" })),
						when("& > svg", raw({ inlineSize: "1rem", blockSize: "1rem" })),
					]}
				>
					<PlaneIcon size={16} />
				</span>
			</span>
		);
	};
};

/**
 * Renders what the stops amount to under the track, such as "Nonstop" or "1 stop · VLS",
 * in the success tone for a nonstop path and the warning tone otherwise.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the label's markup.
 * @example
 * <FlightRoute.Stops>1 stop · VLS</FlightRoute.Stops>
 */
FlightRoute.Stops = function FlightRouteStops(handle: Handle<FlightRoute.StopsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let path = handle.context.get(FlightRoute.Path) as FlightRoute.PathContext | undefined;
		let stops = path?.stops ?? DEFAULT_STOPS;
		return (
			<span
				data-slot="flight-route-stops"
				{...rest}
				mix={mergeMix(
					[
						raw({ textAlign: "center" }),
						truncate(),
						stops > 0 ? fg("warning.emphasis") : fg("success.emphasis"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One hairline run of the track, sharing what is left with every other run.
 *
 * @returns The render function producing the hairline.
 */
function TrackLine() {
	return () => (
		<span
			mix={[raw({ flex: "1 1 0", minInlineSize: "0.5rem" }), bs("1px"), bg("neutral.border")]}
		/>
	);
}

/** Props {@link TrackDot} reads. */
interface TrackDotProps {
	kind: "origin" | "stop";
}

/**
 * A ring on the track: hollow where the flight starts, filled with the warning tone at each
 * stop, so a stop reads by shape as well as colour.
 *
 * @param handle Runtime handle carrying which ring to draw.
 * @returns The render function producing the ring.
 */
function TrackDot(handle: Handle<TrackDotProps>) {
	return () => {
		let stop = handle.props.kind === "stop";
		return (
			<span
				data-slot={stop ? "flight-route-stop" : "flight-route-origin"}
				mix={[
					is(stop ? "0.5rem" : "0.4375rem"),
					bs(stop ? "0.5rem" : "0.4375rem"),
					raw({ flexShrink: 0 }),
					rounded("full"),
					stop
						? [bg("warning.solid"), raw({ boxShadow: "0 0 0 2px var(--ui-bg, Canvas)" })]
						: border({ color: "neutral.border-strong", width: 1.5 }),
				]}
			/>
		);
	};
}

/**
 * Renders one leg: the parts it is given stacked under 34rem; wider, the
 * {@link FlightSegment.Carrier} takes a column before everything else, so legs in a list line
 * their routes up.
 *
 * @param handle Runtime handle carrying the leg's props.
 * @returns The render function producing the leg's markup.
 * @example
 * <FlightSegment>
 * 	<FlightSegment.Carrier>
 * 		<FlightSegment.Mark><LarkwingMark /></FlightSegment.Mark>
 * 		<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
 * 		<FlightSegment.Number>LW 214</FlightSegment.Number>
 * 	</FlightSegment.Carrier>
 * 	<FlightRoute>…</FlightRoute>
 * 	<FlightSegment.Meta>
 * 		<FlightSegment.MetaItem>Aerion 320neo</FlightSegment.MetaItem>
 * 		<FlightSegment.MetaItem>Economy</FlightSegment.MetaItem>
 * 	</FlightSegment.Meta>
 * </FlightSegment>
 */
export function FlightSegment(handle: Handle<FlightSegment.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<div
				data-slot="flight-segment"
				{...rest}
				mix={mergeMix([container(CONTAINER_NAME, "inline-size"), minIs(0)], mix)}
			>
				<div
					data-slot="flight-segment-body"
					mix={[
						grid(),
						raw({ gridTemplateColumns: "minmax(0, 1fr)", rowGap: "0.75rem" }),
						text("sm"),
						at(
							SIDE_BY_SIDE_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "minmax(9rem, 12rem) minmax(0, 1fr)",
								columnGap: "1.5rem",
								rowGap: "0.5rem",
								[`& > :not(${CARRIER})`]: { gridColumn: "2" },
								[`& > ${CARRIER}`]: { gridColumn: "1", gridRow: "1 / span 2" },
								[`&:not(:has(> ${CARRIER}))`]: { gridTemplateColumns: "minmax(0, 1fr)" },
								[`&:not(:has(> ${CARRIER})) > *`]: { gridColumn: "1" },
							}),
						),
					]}
				>
					{children}
				</div>
			</div>
		);
	};
}

/**
 * Renders who flies the leg: a {@link FlightSegment.Mark} beside the airline and flight number
 * stacked, centred on each other. It heads a narrow leg and takes the first column of a wide one.
 *
 * @param handle Runtime handle carrying the carrier's props.
 * @returns The render function producing the carrier's markup.
 * @example
 * <FlightSegment.Carrier>
 * 	<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
 * 	<FlightSegment.Number>LW 214</FlightSegment.Number>
 * </FlightSegment.Carrier>
 */
FlightSegment.Carrier = function FlightSegmentCarrier(handle: Handle<FlightSegment.CarrierProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="flight-segment-carrier"
				{...rest}
				data-flight-segment-part="carrier"
				mix={mergeMix(
					[
						grid(),
						minIs(0),
						raw({
							gridTemplateColumns: "minmax(0, 1fr)",
							columnGap: "0.625rem",
							alignContent: "center",
							alignItems: "center",
							[`&:has(> ${MARK})`]: { gridTemplateColumns: "auto minmax(0, 1fr)" },
							[`&:has(> ${MARK}) > :not(${MARK})`]: { gridColumn: "2" },
							[`& > ${MARK}`]: { gridColumn: "1", gridRow: "1 / span 2" },
							[`&:not(:has(> ${NUMBER})) > ${MARK}`]: { gridRow: "1" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the airline's mark in a 2rem square, hidden from assistive technology since the
 * airline's name beside it says the same.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the mark's markup.
 * @example
 * <FlightSegment.Mark><img src="/airlines/lw.svg" alt="" /></FlightSegment.Mark>
 */
FlightSegment.Mark = function FlightSegmentMark(handle: Handle<FlightSegment.MarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-segment-mark"
				aria-hidden="true"
				{...rest}
				data-flight-segment-part="mark"
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						justify("center"),
						is("2rem"),
						bs("2rem"),
						rounded("md"),
						raw({ flexShrink: 0, overflow: "hidden" }),
						when("& > :is(svg, img)", raw({ inlineSize: "100%", blockSize: "100%" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the operating airline's name on one truncated line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name's markup.
 * @example
 * <FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
 */
FlightSegment.Airline = function FlightSegmentAirline(handle: Handle<FlightSegment.AirlineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-segment-airline"
				{...rest}
				mix={mergeMix([weight("medium"), fg("neutral.emphasis"), truncate()], mix)}
			/>
		);
	};
};

/**
 * Renders the flight number in small muted tabular figures under the airline.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the number's markup.
 * @example
 * <FlightSegment.Number>LW 214</FlightSegment.Number>
 */
FlightSegment.Number = function FlightSegmentNumber(handle: Handle<FlightSegment.NumberProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="flight-segment-number"
				{...rest}
				data-flight-segment-part="number"
				mix={mergeMix([text("xs"), fg("neutral.muted"), tabularNums()], mix)}
			/>
		);
	};
};

/**
 * Renders a muted line of facts about the leg, such as the aircraft and the cabin, with a
 * middot between each {@link FlightSegment.MetaItem} that a screen reader skips.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the meta line's markup.
 * @example
 * <FlightSegment.Meta>
 * 	<FlightSegment.MetaItem>Aerion 320neo</FlightSegment.MetaItem>
 * </FlightSegment.Meta>
 */
FlightSegment.Meta = function FlightSegmentMeta(handle: Handle<FlightSegment.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="flight-segment-meta"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						raw({ padding: 0, listStyle: "none", flexWrap: "wrap" }),
						flex(),
						raw({ columnGap: "0.75rem", rowGap: "0.25rem" }),
						text("xs"),
						fg("neutral.muted"),
						when("& > li + li::before", raw({ content: '"·" / ""', marginInlineEnd: "0.75rem" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one fact on the meta line, such as "Economy" or "Operated by Fenwick Connect".
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the item's markup.
 * @example
 * <FlightSegment.MetaItem>Economy</FlightSegment.MetaItem>
 */
FlightSegment.MetaItem = function FlightSegmentMetaItem(
	handle: Handle<FlightSegment.MetaItemProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <li data-slot="flight-segment-meta-item" {...rest} mix={mergeMix([], mix)} />;
	};
};
