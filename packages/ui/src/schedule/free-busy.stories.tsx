/**
 * When people can meet: their busy and out-of-hours time over a working day with the times everyone
 * can make as bands, and a day with the present minute drawn and nobody free together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Avatar } from "../components/avatar.js";

import { FreeBusy } from "./free-busy.js";

/** A minute of the day as `H:MM`. */
function clock(minute: number): string {
	return `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
}

/** The labels along the axis, one an hour from 8:00 to 18:00. */
const HOURS = Array.from({ length: 11 }, (_, index) => ({
	minute: 480 + index * 60,
	label: `${8 + index}:00`,
}));

/** Three people in three time zones, their time counted on the first one's clock. */
const PEOPLE = [
	{
		id: "noor",
		name: "Noor Haddad",
		detail: "New York · 10:12 AM",
		busy: [
			{ start: 570, end: 600, title: "Standup" },
			{ start: 780, end: 870, title: "Roadmap review" },
		],
		outside: [{ start: 1050, end: 1080 }],
	},
	{
		id: "mara",
		name: "Mara Lindqvist",
		detail: "London · 3:12 PM",
		busy: [{ start: 540, end: 570, title: "Crit prep", tentative: true }],
		outside: [{ start: 750, end: 1080 }],
	},
	{
		id: "tomas",
		name: "Tomás Reyes",
		detail: "Mexico City · 9:12 AM",
		busy: [{ start: 690, end: 720 }],
		outside: [{ start: 480, end: 600 }],
	},
];

/** A day whose meetings leave no hour free for both. */
const FULL_DAY = [
	{
		id: "noor",
		name: "Noor Haddad",
		initials: "NH",
		detail: "New York",
		busy: [
			{ start: 480, end: 690, title: "Quarterly planning" },
			{ start: 780, end: 960, title: "Interviews" },
		],
	},
	{
		id: "priya",
		name: "Priya Raghunathan-Lindqvist",
		initials: "PR",
		detail: "New York",
		busy: [
			{ start: 660, end: 810, title: "Customer visit" },
			{ start: 930, end: 1080, title: "Travel", tentative: true },
		],
	},
	{ id: "tomas", name: "Tomás Reyes", initials: "TR", detail: "New York", busy: [] },
];

export default {
	pickATime: () => (
		<div
			mix={css({
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
			})}
		>
			<FreeBusy
				label="Availability on November 18"
				start={480}
				end={1080}
				hours={HOURS}
				formatTime={clock}
				labels={{ busy: "Busy {times}", free: "Free all day" }}
				items={PEOPLE}
				slots={[
					{ start: 600, end: 690, label: "10:00", href: "/book?at=600", selected: true },
					{ start: 720, end: 750, label: "12:00", href: "/book?at=720" },
				]}
			>
				{(person) => (
					<FreeBusy.Person key={person.id} busy={person.busy} outside={person.outside}>
						<FreeBusy.Name>{person.name}</FreeBusy.Name>
						<FreeBusy.Detail>{person.detail}</FreeBusy.Detail>
					</FreeBusy.Person>
				)}
			</FreeBusy>
		</div>
	),
	noCommonTime: () => (
		<div
			mix={css({
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
			})}
		>
			<FreeBusy
				label="Availability today"
				start={480}
				end={1080}
				hours={HOURS}
				now={735}
				formatTime={clock}
				labels={{ busy: "Busy {times}", free: "Free all day" }}
				items={FULL_DAY}
			>
				{(person) => (
					<FreeBusy.Person key={person.id} busy={person.busy}>
						<FreeBusy.Avatar>
							<Avatar size="sm">
								<Avatar.Fallback>{person.initials}</Avatar.Fallback>
							</Avatar>
						</FreeBusy.Avatar>
						<FreeBusy.Name>{person.name}</FreeBusy.Name>
						<FreeBusy.Detail>{person.detail}</FreeBusy.Detail>
					</FreeBusy.Person>
				)}
			</FreeBusy>
		</div>
	),
} satisfies Stories;
