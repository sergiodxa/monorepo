/**
 * Rows of a flight search: the cheapest round trip, ringed as the page's pick, the fastest one,
 * and a one-way with its details under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";

import { FlightOption } from "./flight-option.js";
import { FlightRoute } from "./flight-segment.js";

/** One end of a route. */
interface Place {
	time: string;
	code: string;
	city: string;
	/** The badge of an arrival on a later day, such as "+1". */
	dayOffset?: string;
}

/** Props {@link Journey} reads. */
interface JourneyProps {
	airline: string;
	from: Place;
	to: Place;
	duration: string;
	stops?: number;
	stopsLabel: string;
}

/** One direction of a result: the airline over its route. */
function Journey(handle: Handle<JourneyProps>) {
	return () => {
		let { airline, from, to, duration, stops = 0, stopsLabel } = handle.props;
		return (
			<FlightOption.Journey>
				<FlightOption.Carrier>
					<FlightOption.Airline>{airline}</FlightOption.Airline>
				</FlightOption.Carrier>
				<FlightRoute>
					<Endpoint {...from} />
					<FlightRoute.Path stops={stops}>
						<FlightRoute.Duration>{duration}</FlightRoute.Duration>
						<FlightRoute.Track />
						<FlightRoute.Stops>{stopsLabel}</FlightRoute.Stops>
					</FlightRoute.Path>
					<Endpoint {...to} />
				</FlightRoute>
			</FlightOption.Journey>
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

/** What a result costs, with its button as the children. */
function Cost(handle: Handle<{ amount: string; detail: string; children: RemixNode }>) {
	return () => (
		<FlightOption.Price>
			<FlightOption.Amount>{handle.props.amount}</FlightOption.Amount>
			<FlightOption.PriceDetail>{handle.props.detail}</FlightOption.PriceDetail>
			<FlightOption.Action>{handle.props.children}</FlightOption.Action>
		</FlightOption.Price>
	);
}

export default {
	roundTrips: () => (
		<ol
			mix={css({
				display: "grid",
				gap: "0.75rem",
				maxInlineSize: "46rem",
				margin: 0,
				padding: 0,
				listStyle: "none",
			})}
		>
			<li>
				<FlightOption aria-label="Larkwing Air, $412" featured>
					<FlightOption.Badges>
						<Badge color="success" variant="secondary">
							Cheapest
						</Badge>
					</FlightOption.Badges>
					<FlightOption.Journeys>
						<Journey
							airline="Larkwing Air"
							from={{ time: "08:40", code: "MRW", city: "Merrow" }}
							to={{ time: "10:55", code: "VLS", city: "Vellis" }}
							duration="2h 15m"
							stopsLabel="Nonstop"
						/>
						<Journey
							airline="Larkwing Air"
							from={{ time: "22:10", code: "VLS", city: "Vellis" }}
							to={{ time: "06:05", code: "MRW", city: "Merrow", dayOffset: "+1" }}
							duration="7h 55m"
							stops={1}
							stopsLabel="1 stop · OSK"
						/>
					</FlightOption.Journeys>
					<Cost amount="$412" detail="Round trip per person">
						<Button>Select</Button>
					</Cost>
				</FlightOption>
			</li>
			<li>
				<FlightOption aria-label="Fenwick Connect, $468">
					<FlightOption.Badges>
						<Badge color="brand" variant="secondary">
							Fastest
						</Badge>
					</FlightOption.Badges>
					<FlightOption.Journeys>
						<Journey
							airline="Fenwick Connect"
							from={{ time: "07:15", code: "MRW", city: "Merrow" }}
							to={{ time: "09:20", code: "VLS", city: "Vellis" }}
							duration="2h 05m"
							stopsLabel="Nonstop"
						/>
						<Journey
							airline="Fenwick Connect"
							from={{ time: "19:40", code: "VLS", city: "Vellis" }}
							to={{ time: "21:50", code: "MRW", city: "Merrow" }}
							duration="2h 10m"
							stopsLabel="Nonstop"
						/>
					</FlightOption.Journeys>
					<Cost amount="$468" detail="Round trip per person">
						<Button variant="outline" color="neutral">
							Select
						</Button>
					</Cost>
				</FlightOption>
			</li>
		</ol>
	),
	oneWayWithDetails: () => (
		<div mix={css({ maxInlineSize: "46rem" })}>
			<FlightOption aria-label="Larkwing Air, $1,184">
				<FlightOption.Journeys>
					<Journey
						airline="Larkwing Air, operated by Fenwick Connect"
						from={{ time: "18:10", code: "MRW", city: "Merrow" }}
						to={{ time: "14:45", code: "KTH", city: "Port Kethra", dayOffset: "+1" }}
						duration="20h 35m"
						stops={2}
						stopsLabel="2 stops · VLS, OSK"
					/>
				</FlightOption.Journeys>
				<Cost amount="$1,184" detail="One way per person">
					<Button variant="outline" color="neutral">
						Select
					</Button>
				</Cost>
				<FlightOption.Details>
					A carry-on and one checked bag are included. Bags are checked through to Port Kethra.
				</FlightOption.Details>
			</FlightOption>
		</div>
	),
} satisfies Stories;
