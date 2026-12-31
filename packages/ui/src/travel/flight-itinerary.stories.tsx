/**
 * A journey with an overnight layover, its legs listed and folded away, and a nonstop one that
 * is all in its header and route.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FlightItinerary } from "./flight-itinerary.js";
import { FlightRoute, FlightSegment } from "./flight-segment.js";

/** One end of a route. */
interface Place {
	time: string;
	code: string;
	city: string;
	/** The badge of an arrival on a later day, such as "+1". */
	dayOffset?: string;
}

/** Props {@link Route} reads. */
interface RouteProps {
	from: Place;
	to: Place;
	duration: string;
	stops?: number;
	stopsLabel?: string;
}

/** A route between two airports, as both the journey's summary and each leg draw it. */
function Route(handle: Handle<RouteProps>) {
	return () => {
		let { from, to, duration, stops = 0, stopsLabel } = handle.props;
		return (
			<FlightRoute>
				<Endpoint {...from} />
				<FlightRoute.Path stops={stops}>
					<FlightRoute.Duration>{duration}</FlightRoute.Duration>
					<FlightRoute.Track />
					{stopsLabel === undefined ? null : <FlightRoute.Stops>{stopsLabel}</FlightRoute.Stops>}
				</FlightRoute.Path>
				<Endpoint {...to} />
			</FlightRoute>
		);
	};
}

/** One end of a route: the time over the airport code and city. */
function Endpoint(handle: Handle<Place>) {
	return () => {
		let { time, code, city, dayOffset } = handle.props;
		return (
			<FlightRoute.End>
				<FlightRoute.Time>
					{time}
					{dayOffset === undefined ? null : (
						<FlightRoute.DayOffset label="arrives the next day">{dayOffset}</FlightRoute.DayOffset>
					)}
				</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>{code}</FlightRoute.Code>
					{city}
				</FlightRoute.Place>
			</FlightRoute.End>
		);
	};
}

/** One Larkwing Air leg of the journey: the carrier, its route and its aircraft and cabin. */
function Leg(handle: Handle<RouteProps & { flight: string; aircraft: string }>) {
	return () => {
		let { flight, aircraft, ...route } = handle.props;
		return (
			<FlightItinerary.Segment>
				<FlightSegment>
					<FlightSegment.Carrier>
						<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
						<FlightSegment.Number>{flight}</FlightSegment.Number>
					</FlightSegment.Carrier>
					<Route {...route} />
					<FlightSegment.Meta>
						<FlightSegment.MetaItem>{aircraft}</FlightSegment.MetaItem>
						<FlightSegment.MetaItem>Economy</FlightSegment.MetaItem>
					</FlightSegment.Meta>
				</FlightSegment>
			</FlightItinerary.Segment>
		);
	};
}

/** Merrow to Oskarn with a night in Vellis; `open` lists its legs. */
function Overnight(handle: Handle<{ open?: boolean }>) {
	return () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<FlightItinerary>
				<FlightItinerary.Header>
					<FlightItinerary.Title>Outbound · Sat 14 Mar</FlightItinerary.Title>
					<FlightItinerary.Airline>Larkwing Air</FlightItinerary.Airline>
					<FlightItinerary.Totals>1 stop · 15h 20m</FlightItinerary.Totals>
				</FlightItinerary.Header>
				<Route
					from={{ time: "18:10", code: "MRW", city: "Merrow" }}
					to={{ time: "09:30", code: "OSK", city: "Oskarn", dayOffset: "+1" }}
					duration="15h 20m"
					stops={1}
				/>
				<FlightItinerary.Details open={handle.props.open}>
					<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
					<FlightItinerary.Legs>
						<Leg
							flight="LW 214"
							aircraft="Aerion 320neo"
							from={{ time: "18:10", code: "MRW", city: "Merrow" }}
							to={{ time: "20:25", code: "VLS", city: "Vellis" }}
							duration="2h 15m"
							stopsLabel="Nonstop"
						/>
						<FlightItinerary.Layover tone="warning">
							10h 05m layover in VLS Vellis
							<FlightItinerary.LayoverNote>
								Overnight · change terminals
							</FlightItinerary.LayoverNote>
						</FlightItinerary.Layover>
						<Leg
							flight="LW 731"
							aircraft="Aerion 220"
							from={{ time: "06:30", code: "VLS", city: "Vellis" }}
							to={{ time: "09:30", code: "OSK", city: "Oskarn" }}
							duration="3h 00m"
							stopsLabel="Nonstop"
						/>
					</FlightItinerary.Legs>
				</FlightItinerary.Details>
			</FlightItinerary>
		</div>
	);
}

export default {
	overnightLayover: () => <Overnight open />,
	folded: () => <Overnight />,
	nonstop: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<FlightItinerary>
				<FlightItinerary.Header>
					<FlightItinerary.Title>Return · Sun 22 Mar</FlightItinerary.Title>
					<FlightItinerary.Airline>Fenwick Connect</FlightItinerary.Airline>
					<FlightItinerary.Totals>Nonstop · 4h 05m</FlightItinerary.Totals>
				</FlightItinerary.Header>
				<Route
					from={{ time: "12:20", code: "OSK", city: "Oskarn" }}
					to={{ time: "16:25", code: "MRW", city: "Merrow" }}
					duration="4h 05m"
					stopsLabel="Nonstop"
				/>
			</FlightItinerary>
		</div>
	),
} satisfies Stories;
