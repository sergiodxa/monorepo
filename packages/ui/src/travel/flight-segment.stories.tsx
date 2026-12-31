/**
 * One flight leg with its airline beside the route, the route alone with no stops, one and two,
 * and the same leg in a narrow column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FlightRoute, FlightSegment } from "./flight-segment.js";

/** An invented airline mark: a swept wing on the brand tile. */
function LarkwingMark() {
	return () => (
		<svg viewBox="0 0 32 32">
			<rect width="32" height="32" rx="7" fill="var(--ui-brand-bg-solid)" />
			<path d="M6 21c6-1 11-5 20-12-3 7-8 12-15 13z" fill="var(--ui-brand-fg-on-solid)" />
		</svg>
	);
}

/** The evening leg from Merrow, landing the next morning. */
function EveningLeg() {
	return () => (
		<FlightSegment>
			<FlightSegment.Carrier>
				<FlightSegment.Mark>
					<LarkwingMark />
				</FlightSegment.Mark>
				<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
				<FlightSegment.Number>LW 214</FlightSegment.Number>
			</FlightSegment.Carrier>
			<FlightRoute>
				<FlightRoute.End label="Departs">
					<FlightRoute.Time dateTime="2026-03-14T22:40">22:40</FlightRoute.Time>
					<FlightRoute.Place>
						<FlightRoute.Code>MRW</FlightRoute.Code>Merrow
					</FlightRoute.Place>
				</FlightRoute.End>
				<FlightRoute.Path stops={1}>
					<FlightRoute.Duration label="Flight time">7h 25m</FlightRoute.Duration>
					<FlightRoute.Track />
					<FlightRoute.Stops>1 stop · VLS</FlightRoute.Stops>
				</FlightRoute.Path>
				<FlightRoute.End label="Arrives">
					<FlightRoute.Time dateTime="2026-03-15T06:05">
						06:05<FlightRoute.DayOffset label="arrives the next day">+1</FlightRoute.DayOffset>
					</FlightRoute.Time>
					<FlightRoute.Place>
						<FlightRoute.Code>OSK</FlightRoute.Code>Oskarn
					</FlightRoute.Place>
				</FlightRoute.End>
			</FlightRoute>
			<FlightSegment.Meta>
				<FlightSegment.MetaItem>Aerion 320neo</FlightSegment.MetaItem>
				<FlightSegment.MetaItem>Economy</FlightSegment.MetaItem>
			</FlightSegment.Meta>
		</FlightSegment>
	);
}

/** A morning route out of Merrow, with as many stops as given. */
function MorningRoute(
	handle: Handle<{ stops: number; label: string; duration: string; lands: string }>,
) {
	return () => (
		<FlightRoute>
			<FlightRoute.End label="Departs">
				<FlightRoute.Time>08:40</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>MRW</FlightRoute.Code>Merrow
				</FlightRoute.Place>
			</FlightRoute.End>
			<FlightRoute.Path stops={handle.props.stops}>
				<FlightRoute.Duration label="Flight time">{handle.props.duration}</FlightRoute.Duration>
				<FlightRoute.Track />
				<FlightRoute.Stops>{handle.props.label}</FlightRoute.Stops>
			</FlightRoute.Path>
			<FlightRoute.End label="Arrives">
				<FlightRoute.Time>{handle.props.lands}</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>KTH</FlightRoute.Code>Port Kethra
				</FlightRoute.Place>
			</FlightRoute.End>
		</FlightRoute>
	);
}

export default {
	wide: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<EveningLeg />
		</div>
	),
	narrowColumn: () => (
		<div mix={css({ maxInlineSize: "18rem" })}>
			<EveningLeg />
		</div>
	),
	stops: () => (
		<div mix={css({ display: "grid", gap: "1.5rem", maxInlineSize: "32rem" })}>
			<MorningRoute stops={0} label="Nonstop" duration="4h 10m" lands="12:50" />
			<MorningRoute stops={1} label="1 stop · VLS" duration="6h 35m" lands="15:15" />
			<MorningRoute stops={2} label="2 stops · VLS, OSK" duration="9h 05m" lands="17:45" />
		</div>
	),
} satisfies Stories;
