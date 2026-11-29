/**
 * Live preview for `FlightItinerary`: an outbound journey from Merrow to Oskarn on one line,
 * opened to show both Larkwing Air legs and the overnight layover in Vellis flagged between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { FlightItinerary } from "@sdxc/ui/travel/flight-itinerary";
import { FlightRoute, FlightSegment } from "@sdxc/ui/travel/flight-segment";

/** The source the page shows, matching the markup below. */
const CODE = `<FlightItinerary>
	<FlightItinerary.Header>
		<FlightItinerary.Title>Outbound · Fri 14 Mar</FlightItinerary.Title>
		<FlightItinerary.Airline>Larkwing Air</FlightItinerary.Airline>
		<FlightItinerary.Totals>1 stop · 15h 20m</FlightItinerary.Totals>
	</FlightItinerary.Header>
	<FlightRoute>
		<FlightRoute.End>…18:10 MRW Merrow</FlightRoute.End>
		<FlightRoute.Path stops={1}>
			<FlightRoute.Duration>15h 20m</FlightRoute.Duration>
			<FlightRoute.Track />
		</FlightRoute.Path>
		<FlightRoute.End>…09:30 +1 OSK Oskarn</FlightRoute.End>
	</FlightRoute>
	<FlightItinerary.Details open>
		<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
		<FlightItinerary.Legs>
			<FlightItinerary.Segment>
				<FlightSegment>…LW 214</FlightSegment>
			</FlightItinerary.Segment>
			<FlightItinerary.Layover tone="warning">
				10h 05m layover in VLS Vellis
				<FlightItinerary.LayoverNote>Overnight · change terminals</FlightItinerary.LayoverNote>
			</FlightItinerary.Layover>
			<FlightItinerary.Segment>
				<FlightSegment>…LW 731</FlightSegment>
			</FlightItinerary.Segment>
		</FlightItinerary.Legs>
	</FlightItinerary.Details>
</FlightItinerary>`;

/** Props {@link Route} reads. */
interface RouteProps {
	from: [time: string, code: string, city: string];
	to: [time: string, code: string, city: string];
	duration: string;
	stops?: number;
	stopsLabel?: string;
	dayOffset?: string;
}

/**
 * A route between two airports, as both the journey's summary and each leg draw it.
 *
 * @param handle Runtime handle carrying the two ends and what lies between them.
 * @returns The render function producing the route.
 */
function Route(handle: Handle<RouteProps>) {
	return () => {
		let { from, to, duration, stops = 0, stopsLabel, dayOffset } = handle.props;
		return (
			<FlightRoute>
				<Endpoint place={from} />
				<FlightRoute.Path stops={stops}>
					<FlightRoute.Duration>{duration}</FlightRoute.Duration>
					<FlightRoute.Track />
					{stopsLabel === undefined ? null : <FlightRoute.Stops>{stopsLabel}</FlightRoute.Stops>}
				</FlightRoute.Path>
				<Endpoint
					place={to}
					offset={
						dayOffset === undefined ? null : (
							<FlightRoute.DayOffset label="arrives the next day">
								{dayOffset}
							</FlightRoute.DayOffset>
						)
					}
				/>
			</FlightRoute>
		);
	};
}

/** Props {@link Endpoint} reads. */
interface EndpointProps {
	place: [time: string, code: string, city: string];
	offset?: RemixNode;
}

/**
 * One end of a route: the time over the airport code and city.
 *
 * @param handle Runtime handle carrying the end's time and place.
 * @returns The render function producing the end.
 */
function Endpoint(handle: Handle<EndpointProps>) {
	return () => {
		let [time, code, city] = handle.props.place;
		return (
			<FlightRoute.End>
				<FlightRoute.Time>
					{time}
					{handle.props.offset}
				</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>{code}</FlightRoute.Code>
					{city}
				</FlightRoute.Place>
			</FlightRoute.End>
		);
	};
}

/** Props {@link Leg} reads. */
interface LegProps extends RouteProps {
	flight: string;
	aircraft: string;
}

/**
 * One Larkwing Air leg of the journey: the carrier, its route and its aircraft and cabin.
 *
 * @param handle Runtime handle carrying the leg's flight, aircraft and route.
 * @returns The render function producing the leg's list item.
 */
function Leg(handle: Handle<LegProps>) {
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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "40rem",
					marginBlock: "1.5rem",
					padding: "1.25rem",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "0.75rem",
				}),
			]}
		>
			<FlightItinerary>
				<FlightItinerary.Header>
					<FlightItinerary.Title>Outbound · Fri 14 Mar</FlightItinerary.Title>
					<FlightItinerary.Airline>Larkwing Air</FlightItinerary.Airline>
					<FlightItinerary.Totals>1 stop · 15h 20m</FlightItinerary.Totals>
				</FlightItinerary.Header>
				<Route
					from={["18:10", "MRW", "Merrow"]}
					to={["09:30", "OSK", "Oskarn"]}
					duration="15h 20m"
					stops={1}
					dayOffset="+1"
				/>
				<FlightItinerary.Details open>
					<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
					<FlightItinerary.Legs>
						<Leg
							flight="LW 214"
							aircraft="Aerion 320neo"
							from={["18:10", "MRW", "Merrow"]}
							to={["20:25", "VLS", "Vellis"]}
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
							from={["06:30", "VLS", "Vellis"]}
							to={["09:30", "OSK", "Oskarn"]}
							duration="3h 00m"
							stopsLabel="Nonstop"
						/>
					</FlightItinerary.Legs>
				</FlightItinerary.Details>
			</FlightItinerary>
		</div>
	),
};
