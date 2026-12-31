/**
 * Days as columns of hours: two zones, an offsite across the all-day lane, meetings sharing an hour
 * and a block that drags, resizes and moves with Alt and the arrows. One event opens its popover, and
 * a single day draws the present minute.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { TimeGrid } from "./time-grid.js";

/** Hour labels for a zone `shift` hours ahead of the first. */
function hours(shift: number): string[] {
	return Array.from({ length: 24 }, (_, hour) => {
		let at = (hour + shift) % 24;
		return `${at % 12 === 0 ? 12 : at % 12} ${at < 12 ? "AM" : "PM"}`;
	});
}

/** The strings every grid shows or announces. */
const LABELS = {
	allDay: "All day",
	now: "Now",
	moved: "{title} moved to {time}",
	resized: "{title} now ends at {time}",
};

/** Three days of a working week; `open` presses the design review as the story loads. */
function ThreeDays(handle: Handle<{ open?: boolean }>) {
	return () => (
		<div
			mix={css({
				display: "flex",
				blockSize: "34rem",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
				"--ui-time-grid-hour": "2.75rem",
			})}
		>
			<TimeGrid
				id="time-grid"
				label="Three days from November 17"
				locale="en-US"
				days={[{ date: "2026-11-17" }, { date: "2026-11-18" }, { date: "2026-11-19" }]}
				zones={[
					{ label: "EST", hours: hours(0) },
					{ label: "GMT", hours: hours(5) },
				]}
				today="2026-11-18"
				workday={{ start: 540, end: 1080 }}
				scrollTo={510}
				spans={[
					{
						id: "offsite",
						start: "2026-11-18",
						end: "2026-11-19",
						title: "Product offsite",
						color: "oklch(0.62 0.1 200)",
					},
				]}
				events={[
					{
						id: "a",
						date: "2026-11-18",
						start: 540,
						end: 600,
						title: "Standup",
						time: "9 – 10 AM",
						color: "oklch(0.52 0.13 320)",
					},
					{
						id: "b",
						date: "2026-11-18",
						start: 570,
						end: 660,
						title: "Design review",
						time: "9:30 – 11 AM",
						detail: "Room Gnomon",
						popover: (
							<p mix={css({ margin: "0", padding: "1rem", maxInlineSize: "16rem" })}>
								Mara presents the onboarding flow; bring one question each.
							</p>
						),
					},
					{
						id: "c",
						date: "2026-11-17",
						start: 600,
						end: 690,
						title: "Planning",
						time: "10 – 11:30 AM",
						editable: true,
						color: "oklch(0.58 0.12 150)",
					},
					{
						id: "d",
						date: "2026-11-19",
						start: 780,
						end: 840,
						title: "Interview",
						time: "1 – 2 PM",
						tentative: true,
					},
				]}
				edit={{
					move: { action: "/events/move" },
					create: { action: "/events/new", method: "get" },
				}}
				labels={LABELS}
				mix={css({ flex: "1 1 auto" })}
			/>
			{handle.props.open ? (
				<label for="time-grid-event-b" hidden data-story-press="">
					Open the design review
				</label>
			) : null}
		</div>
	);
}

export default {
	threeDays: () => <ThreeDays />,
	open: () => <ThreeDays open />,
	/** The line moves on from the instant it was read, so reading it now keeps it at 10:40. */
	today: () => (
		<div
			mix={css({
				display: "flex",
				maxInlineSize: "24rem",
				blockSize: "34rem",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
			})}
		>
			<TimeGrid
				id="day-grid"
				label="Wednesday, November 18"
				locale="en-US"
				days={[{ date: "2026-11-18" }]}
				zones={[{ label: "EST", hours: hours(0) }]}
				today="2026-11-18"
				now={{ date: "2026-11-18", minute: 640, at: Date.now() }}
				workday={{ start: 540, end: 1080 }}
				scrollTo={510}
				events={[
					{
						id: "standup",
						date: "2026-11-18",
						start: 540,
						end: 555,
						title: "Standup",
						time: "9 – 9:15 AM",
						color: "oklch(0.52 0.13 320)",
						past: true,
					},
					{
						id: "review",
						date: "2026-11-18",
						start: 600,
						end: 690,
						title: "Design review",
						time: "10 – 11:30 AM",
						detail: "Room Gnomon",
						href: "/events/review",
					},
				]}
				labels={LABELS}
				mix={css({ flex: "1 1 auto" })}
			/>
		</div>
	),
} satisfies Stories;
