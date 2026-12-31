/**
 * Renders `TripTimeline` in a real browser: days are headings over ordered items, each item is
 * heard with its kind's words and shows its time, status and actions, the rail joins markers
 * within a day and stops at its last item, times move into a column when wide, and it fits 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { TripTimeline } from "./trip-timeline.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Props {@link Simple} reads. */
interface SimpleProps {
	kind: TripTimeline.Kind;
	time?: string;
	title: string;
}

/**
 * An item with only a time and a title.
 *
 * @param handle Runtime handle carrying the item's kind, time and title.
 * @returns The render function producing the item.
 */
function Simple(handle: Handle<SimpleProps>) {
	return () => (
		<TripTimeline.Item kind={handle.props.kind}>
			{handle.props.time === undefined ? null : (
				<TripTimeline.Time>{handle.props.time}</TripTimeline.Time>
			)}
			<TripTimeline.Body>
				<TripTimeline.Title>{handle.props.title}</TripTimeline.Title>
			</TripTimeline.Body>
		</TripTimeline.Item>
	);
}

/** Mounts a two-day trip `width` pixels wide and returns its list. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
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
					<TripTimeline.DayDetail>Day 1 · Merrow</TripTimeline.DayDetail>
				</TripTimeline.DayHeader>
				<TripTimeline.Items>
					<TripTimeline.Item kind="flight">
						<TripTimeline.Time dateTime="2026-03-14T08:40">08:40</TripTimeline.Time>
						<TripTimeline.Body>
							<TripTimeline.Title>LW 214 Merrow → Vellis</TripTimeline.Title>
							<TripTimeline.Status>
								<span>Confirmed</span>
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
					<Simple kind="car" time="11:30" title="Pick up at Tallow Rent" />
					<Simple kind="stay" time="15:00" title="Check in at Hotel Saltmarsh" />
				</TripTimeline.Items>
			</TripTimeline.Day>
			<TripTimeline.Day>
				<TripTimeline.DayHeader>
					<TripTimeline.DayHeading date="2026-03-15">Sat 15 Mar</TripTimeline.DayHeading>
				</TripTimeline.DayHeader>
				<TripTimeline.Items>
					<Simple kind="activity" time="10:00" title="Harbour walking tour" />
					<Simple kind="note" title="Pack a light jacket for the evening" />
				</TripTimeline.Items>
			</TripTimeline.Day>
		</TripTimeline>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=trip-timeline]")!;
}

describe("TripTimeline", () => {
	test("heads each day with its date and lists its items in order", () => {
		let list = mount(640);
		expect(list.tagName).toBe("OL");
		expect(list.getAttribute("aria-label")).toBe("Trip to Vellis");
		let headings = [...list.querySelectorAll("[data-slot=trip-timeline-day-heading]")];
		expect(headings.map((heading) => heading.tagName)).toEqual(["H3", "H3"]);
		expect(headings[0]!.querySelector("time")?.getAttribute("datetime")).toBe("2026-03-14");
		let kinds = [...list.querySelectorAll<HTMLElement>("[data-slot=trip-timeline-item]")].map(
			(item) => item.dataset.kind,
		);
		expect(kinds).toEqual(["flight", "car", "stay", "activity", "note"]);
	});

	test("leads each title with its kind's words and hides the icon", () => {
		let list = mount(640);
		let flight = list.querySelector("[data-kind=flight]")!;
		expect(flight.querySelector("[data-slot=trip-timeline-title]")?.textContent).toBe(
			"Flight: LW 214 Merrow → Vellis",
		);
		expect(
			flight.querySelector("[data-slot=trip-timeline-icon]")?.getAttribute("aria-hidden"),
		).toBe("true");
		expect(flight.querySelector("[data-slot=trip-timeline-status]")?.textContent).toBe("Confirmed");
		expect(flight.querySelector("[data-slot=trip-timeline-actions] a")?.getAttribute("href")).toBe(
			"/trip/lw214.ics",
		);
		expect([...flight.querySelectorAll("[data-slot=trip-timeline-details] li")]).toHaveLength(2);
	});

	test("runs the rail from each marker towards the next and stops at a day's last item", () => {
		let list = mount(640);
		let markers = [...list.querySelectorAll("[data-slot=trip-timeline-marker]")];
		let rail = getComputedStyle(markers[0]!, "::after");
		expect(rail.display).not.toBe("none");
		expect(rail.width).toBe("2px");
		expect(getComputedStyle(markers[2]!, "::after").display).toBe("none");
		let firstIcon = markers[0]!
			.querySelector("[data-slot=trip-timeline-icon]")!
			.getBoundingClientRect();
		let nextIcon = markers[1]!
			.querySelector("[data-slot=trip-timeline-icon]")!
			.getBoundingClientRect();
		let railBottom = firstIcon.top + parseFloat(rail.top) + parseFloat(rail.height);
		expect(railBottom).toBeLessThanOrEqual(nextIcon.top + 0.5);
		expect(railBottom).toBeGreaterThan(nextIcon.top - 8);
	});

	test("sets the time over the title when narrow and in a column before the rail when wide", () => {
		let narrow = mount(360);
		let item = narrow.querySelector("[data-kind=flight]")!;
		let time = item.querySelector("[data-slot=trip-timeline-time]")!.getBoundingClientRect();
		let icon = item.querySelector("[data-slot=trip-timeline-icon]")!.getBoundingClientRect();
		expect(time.left).toBeGreaterThanOrEqual(icon.right);
		mounted?.cleanup();
		document.body.replaceChildren();

		let wide = mount(640);
		item = wide.querySelector("[data-kind=flight]")!;
		time = item.querySelector("[data-slot=trip-timeline-time]")!.getBoundingClientRect();
		icon = item.querySelector("[data-slot=trip-timeline-icon]")!.getBoundingClientRect();
		expect(time.right).toBeLessThanOrEqual(icon.left);
	});

	test("fits a 320px column without overflowing", () => {
		let list = mount(320);
		expect(list.scrollWidth).toBeLessThanOrEqual(320);
		let right = list.getBoundingClientRect().right + 0.5;
		for (let part of list.querySelectorAll("[data-slot]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});

	test("sets the status beside the title and the details under them", () => {
		let item = mount(640).querySelector("[data-kind=flight]")!;
		let title = item.querySelector("[data-slot=trip-timeline-title]")!.getBoundingClientRect();
		let status = item.querySelector("[data-slot=trip-timeline-status]")!.getBoundingClientRect();
		let details = item.querySelector("[data-slot=trip-timeline-details]")!.getBoundingClientRect();
		expect(status.top).toBe(title.top);
		expect(status.left).toBeGreaterThan(title.right - 0.5);
		expect(details.top).toBeGreaterThanOrEqual(title.bottom);
	});

	test("draws a title alone with no kind words and an item's own glyph over the rail", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<ol>
				<TripTimeline.Item kind="stay">
					<TripTimeline.ItemIcon>
						<svg data-custom="" />
					</TripTimeline.ItemIcon>
					<TripTimeline.Body>
						<TripTimeline.Title>Check in</TripTimeline.Title>
					</TripTimeline.Body>
				</TripTimeline.Item>
			</ol>,
			{ container: host },
		);
		expect(host.querySelector("[data-slot=trip-timeline-title]")?.textContent).toBe("Check in");
		let own = host.querySelector<HTMLElement>("[data-slot=trip-timeline-icon]")!;
		expect(getComputedStyle(own).visibility).toBe("hidden");
		let custom = host.querySelector("[data-slot=trip-timeline-item-icon]")!.getBoundingClientRect();
		let ownRect = own.getBoundingClientRect();
		expect(custom.left).toBe(ownRect.left);
		expect(custom.top).toBe(ownRect.top);
	});

	test.each([360, 640])("keeps an item without a time on the rail at %ipx", (width) => {
		let list = mount(width);
		let left = (kind: string, slot: string) =>
			list
				.querySelector(`[data-kind=${kind}] [data-slot=trip-timeline-${slot}]`)!
				.getBoundingClientRect().left;
		expect(left("note", "icon")).toBe(left("activity", "icon"));
		expect(left("note", "title")).toBe(left("activity", "title"));
	});
});
