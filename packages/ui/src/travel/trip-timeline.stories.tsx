/**
 * Two days of a trip on one rail: a flight, a car and a hotel with their status and links, then
 * an activity and a note.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Badge } from "../components/badge.js";

import { TripTimeline } from "./trip-timeline.js";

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

/** One booked moment: its time, title, status, detail lines and actions, each when given. */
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
								<TripTimeline.Detail key={line}>{line}</TripTimeline.Detail>
							))}
						</TripTimeline.Details>
					)}
					{actions === undefined ? null : <TripTimeline.Actions>{actions}</TripTimeline.Actions>}
				</TripTimeline.Body>
			</TripTimeline.Item>
		);
	};
}

export default {
	twoDays: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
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
						<TripTimeline.DayHeading date="2026-03-14">Sat 14 Mar</TripTimeline.DayHeading>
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
							actions={<a href="/trips/vellis.ics">Add to calendar</a>}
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
									<a href="/trips/vellis/directions">Directions</a>
									<a href="/trips/vellis.ics">Add to calendar</a>
								</>
							}
						/>
					</TripTimeline.Items>
				</TripTimeline.Day>
				<TripTimeline.Day>
					<TripTimeline.DayHeader>
						<TripTimeline.DayHeading date="2026-03-15">Sun 15 Mar</TripTimeline.DayHeading>
						<TripTimeline.DayDetail>Day 2 · Vellis</TripTimeline.DayDetail>
					</TripTimeline.DayHeader>
					<TripTimeline.Items>
						<Entry
							kind="activity"
							time="10:00"
							dateTime="2026-03-15T10:00"
							title="Harbor walking tour"
							details={["Meet at the lighthouse steps · 2h"]}
						/>
						<Entry kind="note" title="Pack a light jacket for the evening" />
					</TripTimeline.Items>
				</TripTimeline.Day>
			</TripTimeline>
		</div>
	),
} satisfies Stories;
