/**
 * Renders `FlightItinerary` in a real browser: the trip reads on one line while closed, the
 * native toggle opens every leg and the layover between them with no script, a warning
 * layover stands apart, and the journey fits a 320px column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { FlightItinerary } from "./flight-itinerary.js";
import { FlightRoute, FlightSegment } from "./flight-segment.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Props {@link Route} reads. */
interface RouteProps {
	from: string;
	departs: string;
	to: string;
	lands: string;
	duration: string;
	stops?: number;
}

/**
 * A compact route between two airports with its stops.
 *
 * @param handle Runtime handle carrying the two ends and the stop count.
 * @returns The render function producing the route.
 */
function Route(handle: Handle<RouteProps>) {
	return () => {
		let { from, departs, to, lands, duration, stops = 0 } = handle.props;
		return (
			<FlightRoute>
				<FlightRoute.End>
					<FlightRoute.Time>{departs}</FlightRoute.Time>
					<FlightRoute.Place>
						<FlightRoute.Code>{from}</FlightRoute.Code>
					</FlightRoute.Place>
				</FlightRoute.End>
				<FlightRoute.Path stops={stops}>
					<FlightRoute.Duration>{duration}</FlightRoute.Duration>
					<FlightRoute.Track />
				</FlightRoute.Path>
				<FlightRoute.End>
					<FlightRoute.Time>{lands}</FlightRoute.Time>
					<FlightRoute.Place>
						<FlightRoute.Code>{to}</FlightRoute.Code>
					</FlightRoute.Place>
				</FlightRoute.End>
			</FlightRoute>
		);
	};
}

/** Mounts a one-stop overnight journey `width` pixels wide and returns its section. */
function mount(width: number, open?: boolean): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<FlightItinerary>
			<FlightItinerary.Header>
				<FlightItinerary.Title>Outbound · Fri 14 Mar</FlightItinerary.Title>
				<FlightItinerary.Airline>Larkwing Air</FlightItinerary.Airline>
				<FlightItinerary.Totals>1 stop · 15h 20m</FlightItinerary.Totals>
			</FlightItinerary.Header>
			<Route from="MRW" departs="18:10" to="OSK" lands="09:30" duration="15h 20m" stops={1} />
			<FlightItinerary.Details open={open}>
				<FlightItinerary.Toggle>Flight details</FlightItinerary.Toggle>
				<FlightItinerary.Legs>
					<FlightItinerary.Segment>
						<FlightSegment>
							<FlightSegment.Carrier>
								<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
								<FlightSegment.Number>LW 214</FlightSegment.Number>
							</FlightSegment.Carrier>
							<Route from="MRW" departs="18:10" to="VLS" lands="20:25" duration="2h 15m" />
						</FlightSegment>
					</FlightItinerary.Segment>
					<FlightItinerary.Layover tone="warning">
						10h 05m layover in VLS Vellis
						<FlightItinerary.LayoverNote>Overnight · change terminals</FlightItinerary.LayoverNote>
					</FlightItinerary.Layover>
					<FlightItinerary.Segment>
						<FlightSegment>
							<FlightSegment.Carrier>
								<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
								<FlightSegment.Number>LW 731</FlightSegment.Number>
							</FlightSegment.Carrier>
							<Route from="VLS" departs="06:30" to="OSK" lands="09:30" duration="3h 00m" />
						</FlightSegment>
					</FlightItinerary.Segment>
				</FlightItinerary.Legs>
			</FlightItinerary.Details>
		</FlightItinerary>,
		{ container: host },
	);
	return host.querySelector("section")!;
}

describe("FlightItinerary", () => {
	test("reads the title, stop count and total duration over the trip's one line", () => {
		let section = mount(480);
		expect(section.querySelector("[data-slot=flight-itinerary-title]")?.textContent).toBe(
			"Outbound · Fri 14 Mar",
		);
		expect(section.querySelector("[data-slot=flight-itinerary-totals]")?.textContent).toBe(
			"1 stop · 15h 20m",
		);
		let summaryRoute = section.querySelector(":scope > [data-slot=flight-route]")!;
		expect(summaryRoute.querySelectorAll("[data-slot=flight-route-stop]")).toHaveLength(1);
	});

	test("keeps the legs folded until the native toggle opens them", () => {
		let section = mount(480);
		let details = section.querySelector("details")!;
		let legs = section.querySelector<HTMLElement>("[data-slot=flight-itinerary-legs]")!;
		expect(details.open).toBe(false);
		expect(legs.checkVisibility()).toBe(false);

		section.querySelector<HTMLElement>("summary")!.click();
		expect(details.open).toBe(true);
		expect(legs.checkVisibility()).toBe(true);
		expect(section.querySelectorAll("[data-slot=flight-segment]")).toHaveLength(2);

		section.querySelector<HTMLElement>("summary")!.click();
		expect(details.open).toBe(false);
	});

	test("names the toggle with its own words and hides the chevron", () => {
		let section = mount(480);
		let summary = section.querySelector("summary")!;
		expect(summary.textContent).toBe("Flight details");
		expect(summary.querySelector("svg")?.closest("[aria-hidden=true]")).not.toBeNull();
	});

	test("lists legs and layovers in order, the warning layover set apart", () => {
		let section = mount(480, true);
		let slots = [...section.querySelectorAll("[data-slot=flight-itinerary-legs] > li")].map(
			(item) => item.getAttribute("data-slot"),
		);
		expect(slots).toEqual([
			"flight-itinerary-segment",
			"flight-itinerary-layover",
			"flight-itinerary-segment",
		]);
		let layover = section.querySelector<HTMLElement>("[data-slot=flight-itinerary-layover]")!;
		expect(layover.dataset.tone).toBe("warning");
		expect(layover.textContent).toContain("Overnight · change terminals");
		expect(getComputedStyle(layover).borderTopStyle).toBe("solid");
		let plain = section.querySelector("[data-slot=flight-itinerary-segment]")!;
		expect(getComputedStyle(layover).borderTopWidth).toBe("1px");
		expect(layover.querySelector("[aria-hidden=true] svg")).not.toBeNull();
		expect(plain.querySelector("[data-tone]")).toBeNull();
	});

	test("fits a 320px column open, without overflowing", () => {
		let section = mount(320, true);
		expect(section.scrollWidth).toBeLessThanOrEqual(320);
		let right = section.getBoundingClientRect().right + 0.5;
		for (let part of section.querySelectorAll("[data-slot]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});

	test("puts the note under the words beside the glyph, and lets a custom glyph replace it", () => {
		let host = document.createElement("div");
		host.style.width = "320px";
		document.body.appendChild(host);
		mounted = render(
			<ol>
				<FlightItinerary.Layover>
					1h layover
					<FlightItinerary.LayoverNote>Short</FlightItinerary.LayoverNote>
				</FlightItinerary.Layover>
				<FlightItinerary.Layover>
					<FlightItinerary.LayoverIcon>
						<svg data-custom="" />
					</FlightItinerary.LayoverIcon>
					2h layover
				</FlightItinerary.Layover>
			</ol>,
			{ container: host },
		);
		let [first, second] = host.querySelectorAll<HTMLElement>(
			"[data-slot=flight-itinerary-layover]",
		);
		expect(first!.dataset.tone).toBe("default");
		let glyph = first!.querySelector("[aria-hidden=true]")!.getBoundingClientRect();
		let note = first!
			.querySelector("[data-slot=flight-itinerary-layover-note]")!
			.getBoundingClientRect();
		expect(note.left).toBeGreaterThanOrEqual(glyph.right);
		expect(note.top).toBeGreaterThan(glyph.top);
		let toneIcon = second!.querySelector<HTMLElement>("[data-flight-itinerary-part=tone-icon]")!;
		expect(getComputedStyle(toneIcon).display).toBe("none");
		expect(second!.querySelector("[data-custom]")!.getBoundingClientRect().width).toBeGreaterThan(
			0,
		);
	});
});
