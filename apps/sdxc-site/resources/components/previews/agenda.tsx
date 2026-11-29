/**
 * Live preview for `Agenda`: three days of a schedule, today's heading in the brand colour, a
 * row that opens a popover, one that links, a tentative invitation and an event already over.
 * Narrow the frame and each day's date stacks above its events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Agenda } from "@sdxc/ui/schedule/agenda";

/** The source the page shows, matching the markup below apart from the preview's frame. */
const CODE = `<Agenda id="schedule" label="Next three days" today="2026-11-18">
	<Agenda.Days>
		<Agenda.Day date="2026-11-18">
			<Agenda.Event>
				<Agenda.Time>9:30 – 9:45 AM</Agenda.Time>
				<Agenda.Title>Standup</Agenda.Title>
				<Agenda.Detail>Huddle</Agenda.Detail>
			</Agenda.Event>
			<Agenda.Event>
				<Agenda.Time>2 – 3 PM</Agenda.Time>
				<Agenda.Title>Design crit</Agenda.Title>
				<Agenda.Popover><EventCard /></Agenda.Popover>
			</Agenda.Event>
		</Agenda.Day>
		<Agenda.Day date="2026-11-19">
			<Agenda.Event href="/events/retro">
				<Agenda.Time>3:30 – 4:30 PM</Agenda.Time>
				<Agenda.Title>Sprint retro</Agenda.Title>
			</Agenda.Event>
		</Agenda.Day>
	</Agenda.Days>
</Agenda>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "min(100%, 36rem)",
					maxBlockSize: "22rem",
					overflowY: "auto",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "var(--ui-radius-lg)",
					paddingInline: "0.5rem",
				}),
			]}
		>
			<Agenda id="preview-agenda" label="Next three days" locale="en-US" today="2026-11-18">
				<Agenda.Days>
					<Agenda.Day date="2026-11-18" href="#2026-11-18">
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
								<p mix={[raw({ margin: "0", padding: "1rem", maxInlineSize: "16rem" })]}>
									Mara presents the onboarding flow; bring one question each.
								</p>
							</Agenda.Popover>
						</Agenda.Event>
						<Agenda.Event color="oklch(0.6 0.14 40)" tentative>
							<Agenda.Time>4 – 5 PM</Agenda.Time>
							<Agenda.Title>Metrics walkthrough</Agenda.Title>
						</Agenda.Event>
					</Agenda.Day>
					<Agenda.Day date="2026-11-19" href="#2026-11-19">
						<Agenda.Event color="oklch(0.58 0.12 150)">
							<Agenda.Time>8 – 8:45 AM</Agenda.Time>
							<Agenda.Title>Dentist</Agenda.Title>
							<Agenda.Detail>5th Ave</Agenda.Detail>
						</Agenda.Event>
						<Agenda.Event href="#retro">
							<Agenda.Time>3:30 – 4:30 PM</Agenda.Time>
							<Agenda.Title>Sprint retro</Agenda.Title>
						</Agenda.Event>
					</Agenda.Day>
					<Agenda.Day date="2026-11-20" href="#2026-11-20">
						<Agenda.Event color="oklch(0.62 0.1 200)">
							<Agenda.Time>All day</Agenda.Time>
							<Agenda.Title>Product offsite</Agenda.Title>
						</Agenda.Event>
					</Agenda.Day>
				</Agenda.Days>
			</Agenda>
		</div>
	),
};
