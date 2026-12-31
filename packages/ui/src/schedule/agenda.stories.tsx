/**
 * A schedule as a list of days: rows that open a popover or lead to a page, a tentative invitation,
 * an event already over, and a week with nothing in it. Each date stacks above its events when narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Agenda } from "./agenda.js";

/** Three days of events, one of which opens its details. */
function NextDays() {
	return () => (
		<Agenda
			id="agenda"
			label="Next three days"
			locale="en-US"
			today="2026-11-18"
			mix={css({ maxInlineSize: "36rem" })}
		>
			<Agenda.Days>
				<Agenda.Day date="2026-11-18" href="/days/2026-11-18">
					<Agenda.Event color="oklch(0.52 0.13 320)" past>
						<Agenda.Time>9:30 – 9:45 AM</Agenda.Time>
						<Agenda.Title>Standup</Agenda.Title>
						<Agenda.Detail>Huddle · #product</Agenda.Detail>
					</Agenda.Event>
					<Agenda.Event>
						<Agenda.Time>2 – 3 PM</Agenda.Time>
						<Agenda.Title>Design crit</Agenda.Title>
						<Agenda.Detail>Video call</Agenda.Detail>
						<Agenda.Popover>
							<p mix={css({ margin: "0", padding: "1rem", maxInlineSize: "16rem" })}>
								Mara presents the onboarding flow; bring one question each.
							</p>
						</Agenda.Popover>
					</Agenda.Event>
					<Agenda.Event color="oklch(0.6 0.14 40)" tentative>
						<Agenda.Time>4 – 5 PM</Agenda.Time>
						<Agenda.Title>Metrics walkthrough</Agenda.Title>
					</Agenda.Event>
				</Agenda.Day>
				<Agenda.Day date="2026-11-19" href="/days/2026-11-19">
					<Agenda.Event color="oklch(0.58 0.12 150)">
						<Agenda.Time>8 – 8:45 AM</Agenda.Time>
						<Agenda.Title>Dentist</Agenda.Title>
						<Agenda.Detail>5th Ave</Agenda.Detail>
					</Agenda.Event>
					<Agenda.Event href="/events/retro">
						<Agenda.Time>3:30 – 4:30 PM</Agenda.Time>
						<Agenda.Title>Sprint retro</Agenda.Title>
					</Agenda.Event>
				</Agenda.Day>
				<Agenda.Day date="2026-11-20" href="/days/2026-11-20">
					<Agenda.Event color="oklch(0.62 0.1 200)">
						<Agenda.Time>All day</Agenda.Time>
						<Agenda.Title>Product offsite</Agenda.Title>
					</Agenda.Event>
				</Agenda.Day>
			</Agenda.Days>
		</Agenda>
	);
}

export default {
	threeDays: () => <NextDays />,
	empty: () => (
		<Agenda id="agenda" label="Next three days" mix={css({ maxInlineSize: "36rem" })}>
			<Agenda.Empty>Nothing scheduled this week</Agenda.Empty>
		</Agenda>
	),
	open: () => (
		<div data-story-press="[popovertarget]">
			<NextDays />
		</div>
	),
} satisfies Stories;
