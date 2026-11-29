/**
 * Live preview for `TripTimeline`: the first two days of a trip to Vellis, a flight, a rental
 * car and a hotel check-in on day one and a walking tour and a packing note on day two, each
 * on the rail with its time, status and an "Add to calendar" link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Badge } from "@sdxc/ui";
import { TripTimeline } from "@sdxc/ui/travel/trip-timeline";

/** The source the page shows, matching the markup below. */
const CODE = `<TripTimeline aria-label="Trip to Vellis" kindLabels={{ flight: "Flight", stay: "Stay", car: "Car" }}>
	<TripTimeline.Day>
		<TripTimeline.DayHeader>
			<TripTimeline.DayHeading date="2026-03-14">Fri 14 Mar</TripTimeline.DayHeading>
			<TripTimeline.DayDetail>Day 1 · Merrow → Vellis</TripTimeline.DayDetail>
		</TripTimeline.DayHeader>
		<TripTimeline.Items>
			<TripTimeline.Item kind="flight">
				<TripTimeline.Time dateTime="2026-03-14T08:40">08:40</TripTimeline.Time>
				<TripTimeline.Body>
					<TripTimeline.Title>LW 214 Merrow → Vellis</TripTimeline.Title>
					<TripTimeline.Status>
						<Badge color="success" variant="secondary">Confirmed</Badge>
					</TripTimeline.Status>
					<TripTimeline.Details>
						<TripTimeline.Detail>Terminal 2 · Gate B14</TripTimeline.Detail>
						<TripTimeline.Detail>Confirmation LWX4Q2</TripTimeline.Detail>
					</TripTimeline.Details>
					<TripTimeline.Actions>
						<a href="/trip/lw214.ics">Add to calendar</a>
					</TripTimeline.Actions>
				</TripTimeline.Body>
			</TripTimeline.Item>
			…
		</TripTimeline.Items>
	</TripTimeline.Day>
</TripTimeline>`;

/** Props {@link Entry} reads. */
interface EntryProps {
	kind: TripTimeline.Kind;
	time?: string;
	dateTime?: string;
	title: string;
	details?: string[];
	status?: RemixNode;
	actions?: RemixNode;
}

/**
 * One booked moment: its time, title, status, detail lines and actions, each when given.
 *
 * @param handle Runtime handle carrying the entry's kind and content.
 * @returns The render function producing the entry.
 */
function Entry(handle: Handle<EntryProps>) {
	return () => {
		let { kind, time, dateTime, title, details, status, actions } = handle.props;
		return (
			<TripTimeline.Item kind={kind}>
				{time === undefined ? null : (
					<TripTimeline.Time dateTime={dateTime}>{time}</TripTimeline.Time>
				)}
				<TripTimeline.Body>
					<TripTimeline.Title>{title}</TripTimeline.Title>
					{status === undefined ? null : <TripTimeline.Status>{status}</TripTimeline.Status>}
					{details === undefined ? null : (
						<TripTimeline.Details>
							{details.map((line) => (
								<TripTimeline.Detail>{line}</TripTimeline.Detail>
							))}
						</TripTimeline.Details>
					)}
					{actions === undefined ? null : <TripTimeline.Actions>{actions}</TripTimeline.Actions>}
				</TripTimeline.Body>
			</TripTimeline.Item>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "40rem", marginBlock: "1.5rem" })]}>
			<TripTimeline
				aria-label="Trip to Vellis"
				kindLabels={{
					flight: "Flight",
					stay: "Stay",
					car: "Car",
					activity: "Activity",
					note: "Note",
				}}
			>
				<TripTimeline.Day>
					<TripTimeline.DayHeader>
						<TripTimeline.DayHeading date="2026-03-14">Fri 14 Mar</TripTimeline.DayHeading>
						<TripTimeline.DayDetail>Day 1 · Merrow → Vellis</TripTimeline.DayDetail>
					</TripTimeline.DayHeader>
					<TripTimeline.Items>
						<Entry
							kind="flight"
							time="08:40"
							dateTime="2026-03-14T08:40"
							title="LW 214 Merrow → Vellis"
							details={["Terminal 2 · Gate B14 · Seat 14C", "Confirmation LWX4Q2"]}
							status={
								<Badge color="success" variant="secondary">
									Confirmed
								</Badge>
							}
							actions={<a href="#calendar">Add to calendar</a>}
						/>
						<Entry
							kind="car"
							time="11:30"
							dateTime="2026-03-14T11:30"
							title="Pick up at Tallow Rent"
							details={["Vellis Airport, arrivals hall", "Compact · Velo C3 or similar"]}
							status={
								<Badge color="success" variant="secondary">
									Confirmed
								</Badge>
							}
						/>
						<Entry
							kind="stay"
							time="15:00"
							dateTime="2026-03-14T15:00"
							title="Check in at Hotel Saltmarsh"
							details={["12 Quay Row, Vellis", "5 nights · Double room"]}
							status={
								<Badge color="warning" variant="secondary">
									Pay at hotel
								</Badge>
							}
							actions={
								<>
									<a href="#directions">Directions</a>
									<a href="#calendar">Add to calendar</a>
								</>
							}
						/>
					</TripTimeline.Items>
				</TripTimeline.Day>
				<TripTimeline.Day>
					<TripTimeline.DayHeader>
						<TripTimeline.DayHeading date="2026-03-15">Sat 15 Mar</TripTimeline.DayHeading>
						<TripTimeline.DayDetail>Day 2 · Vellis</TripTimeline.DayDetail>
					</TripTimeline.DayHeader>
					<TripTimeline.Items>
						<Entry
							kind="activity"
							time="10:00"
							dateTime="2026-03-15T10:00"
							title="Harbour walking tour"
							details={["Meet at the lighthouse steps · 2h"]}
						/>
						<Entry kind="note" title="Pack a light jacket for the evening" />
					</TripTimeline.Items>
				</TripTimeline.Day>
			</TripTimeline>
		</div>
	),
};
