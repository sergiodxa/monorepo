/**
 * Live preview for `FlightOption`: two round-trip results, the cheapest ringed as featured
 * with a one-stop overnight return, each with its price, badge and a select button that
 * submits the form with no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Badge, Button } from "@sdxc/ui";
import { FlightOption } from "@sdxc/ui/travel/flight-option";
import { FlightRoute } from "@sdxc/ui/travel/flight-segment";

/** The source the page shows, matching the markup below. */
const CODE = `<FlightOption aria-label="Larkwing Air, $412" featured>
	<FlightOption.Badges>
		<Badge color="success" variant="secondary">Cheapest</Badge>
	</FlightOption.Badges>
	<FlightOption.Journeys>
		<FlightOption.Journey>
			<FlightOption.Carrier>
				<FlightOption.Airline>Larkwing Air</FlightOption.Airline>
			</FlightOption.Carrier>
			<FlightRoute>
				<FlightRoute.End>
					<FlightRoute.Time>22:10</FlightRoute.Time>
					<FlightRoute.Place><FlightRoute.Code>VLS</FlightRoute.Code>Vellis</FlightRoute.Place>
				</FlightRoute.End>
				<FlightRoute.Path stops={1}>
					<FlightRoute.Duration>7h 55m</FlightRoute.Duration>
					<FlightRoute.Track />
					<FlightRoute.Stops>1 stop · OSK</FlightRoute.Stops>
				</FlightRoute.Path>
				<FlightRoute.End>
					<FlightRoute.Time>
						06:05<FlightRoute.DayOffset label="arrives the next day">+1</FlightRoute.DayOffset>
					</FlightRoute.Time>
					<FlightRoute.Place><FlightRoute.Code>MRW</FlightRoute.Code>Merrow</FlightRoute.Place>
				</FlightRoute.End>
			</FlightRoute>
		</FlightOption.Journey>
	</FlightOption.Journeys>
	<FlightOption.Price>
		<FlightOption.Amount>$412</FlightOption.Amount>
		<FlightOption.PriceDetail>Round trip per person</FlightOption.PriceDetail>
		<FlightOption.Action>
			<Button type="submit" name="option" value="lw-214">Select</Button>
		</FlightOption.Action>
	</FlightOption.Price>
</FlightOption>`;

/** Props {@link Journey} reads. */
interface JourneyProps {
	airline: string;
	from: [time: string, code: string, city: string];
	to: [time: string, code: string, city: string];
	duration: string;
	stops?: number;
	stopsLabel: string;
	dayOffset?: string;
}

/**
 * One direction of a result: the airline over its route, the way every row on the page
 * draws it.
 *
 * @param handle Runtime handle carrying the journey's airline, ends and stops.
 * @returns The render function producing the journey's list item.
 */
function Journey(handle: Handle<JourneyProps>) {
	return () => {
		let { airline, from, to, duration, stops = 0, stopsLabel, dayOffset } = handle.props;
		return (
			<FlightOption.Journey>
				<FlightOption.Carrier>
					<FlightOption.Airline>{airline}</FlightOption.Airline>
				</FlightOption.Carrier>
				<FlightRoute>
					<Endpoint time={from[0]} code={from[1]} city={from[2]} />
					<FlightRoute.Path stops={stops}>
						<FlightRoute.Duration>{duration}</FlightRoute.Duration>
						<FlightRoute.Track />
						<FlightRoute.Stops>{stopsLabel}</FlightRoute.Stops>
					</FlightRoute.Path>
					<Endpoint
						time={to[0]}
						code={to[1]}
						city={to[2]}
						offset={
							dayOffset === undefined ? null : (
								<FlightRoute.DayOffset label="arrives the next day">
									{dayOffset}
								</FlightRoute.DayOffset>
							)
						}
					/>
				</FlightRoute>
			</FlightOption.Journey>
		);
	};
}

/** Props {@link Endpoint} reads. */
interface EndpointProps {
	time: string;
	code: string;
	city: string;
	offset?: RemixNode;
}

/**
 * One end of a route: the time over the airport code and city.
 *
 * @param handle Runtime handle carrying the end's time and place.
 * @returns The render function producing the end.
 */
function Endpoint(handle: Handle<EndpointProps>) {
	return () => (
		<FlightRoute.End>
			<FlightRoute.Time>
				{handle.props.time}
				{handle.props.offset}
			</FlightRoute.Time>
			<FlightRoute.Place>
				<FlightRoute.Code>{handle.props.code}</FlightRoute.Code>
				{handle.props.city}
			</FlightRoute.Place>
		</FlightRoute.End>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<form
			action="#select"
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "46rem",
					marginBlock: "1.5rem",
				}),
			]}
		>
			<ol
				mix={[raw({ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "0.75rem" })]}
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
								from={["08:40", "MRW", "Merrow"]}
								to={["10:55", "VLS", "Vellis"]}
								duration="2h 15m"
								stopsLabel="Nonstop"
							/>
							<Journey
								airline="Larkwing Air"
								from={["22:10", "VLS", "Vellis"]}
								to={["06:05", "MRW", "Merrow"]}
								duration="7h 55m"
								stops={1}
								stopsLabel="1 stop · OSK"
								dayOffset="+1"
							/>
						</FlightOption.Journeys>
						<FlightOption.Price>
							<FlightOption.Amount>$412</FlightOption.Amount>
							<FlightOption.PriceDetail>Round trip per person</FlightOption.PriceDetail>
							<FlightOption.Action>
								<Button type="submit" name="option" value="lw-214">
									Select
								</Button>
							</FlightOption.Action>
						</FlightOption.Price>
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
								from={["07:15", "MRW", "Merrow"]}
								to={["09:20", "VLS", "Vellis"]}
								duration="2h 05m"
								stopsLabel="Nonstop"
							/>
							<Journey
								airline="Fenwick Connect"
								from={["19:40", "VLS", "Vellis"]}
								to={["21:50", "MRW", "Merrow"]}
								duration="2h 10m"
								stopsLabel="Nonstop"
							/>
						</FlightOption.Journeys>
						<FlightOption.Price>
							<FlightOption.Amount>$468</FlightOption.Amount>
							<FlightOption.PriceDetail>Round trip per person</FlightOption.PriceDetail>
							<FlightOption.Action>
								<Button type="submit" name="option" value="fc-88" variant="outline" color="neutral">
									Select
								</Button>
							</FlightOption.Action>
						</FlightOption.Price>
					</FlightOption>
				</li>
			</ol>
		</form>
	),
};
