/**
 * Renders `FlightSegment` and `FlightRoute` in a real browser: the leg reads departure,
 * duration and arrival in order, the track draws a dot per stop, the day badge is heard as
 * its label, the airline moves beside the route when wide, and nothing overflows at 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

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

/**
 * An overnight one-stop route from Merrow to Oskarn, its hidden words making it a sentence.
 *
 * @returns The render function producing the route.
 */
function OvernightRoute() {
	return () => (
		<FlightRoute>
			<FlightRoute.End label="Departs">
				<FlightRoute.Time dateTime="2026-03-14T22:40">22:40</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>MRW</FlightRoute.Code>Merrow
				</FlightRoute.Place>
			</FlightRoute.End>
			<FlightRoute.Path stops={1}>
				<FlightRoute.Duration label="Flight time">7h 25m</FlightRoute.Duration>
				<FlightRoute.Track />
				<FlightRoute.Stops>1 stop · VLS</FlightRoute.Stops>
			</FlightRoute.Path>
			<FlightRoute.End label="Arrives">
				<FlightRoute.Time dateTime="2026-03-15T06:05">
					06:05<FlightRoute.DayOffset label="arrives the next day">+1</FlightRoute.DayOffset>
				</FlightRoute.Time>
				<FlightRoute.Place>
					<FlightRoute.Code>OSK</FlightRoute.Code>Oskarn
				</FlightRoute.Place>
			</FlightRoute.End>
		</FlightRoute>
	);
}

/** Mounts an overnight one-stop leg `width` pixels wide and returns its host. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<FlightSegment>
			<FlightSegment.Carrier>
				<FlightSegment.Mark>
					<svg viewBox="0 0 10 10" />
				</FlightSegment.Mark>
				<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
				<FlightSegment.Number>LW 214</FlightSegment.Number>
			</FlightSegment.Carrier>
			<OvernightRoute />
			<FlightSegment.Meta>
				<FlightSegment.MetaItem>Aerion 320neo</FlightSegment.MetaItem>
				<FlightSegment.MetaItem>Economy</FlightSegment.MetaItem>
			</FlightSegment.Meta>
		</FlightSegment>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=flight-segment]")!;
}

describe("FlightSegment", () => {
	test("reads the airline, then departure, duration and arrival in order", () => {
		let segment = mount(480);
		expect(segment.querySelector("[data-slot=flight-segment-airline]")?.textContent).toBe(
			"Larkwing Air",
		);
		expect(segment.querySelector("[data-slot=flight-segment-number]")?.textContent).toBe("LW 214");
		let route = segment.querySelector("[data-slot=flight-route]")!;
		let [departure, arrival] = route.querySelectorAll("[data-slot=flight-route-end]");
		expect(departure?.textContent).toBe("Departs 22:40MRWMerrow");
		expect(route.querySelector("[data-slot=flight-route-duration]")?.textContent).toBe(
			"Flight time 7h 25m",
		);
		expect(arrival?.querySelector("time")?.getAttribute("datetime")).toBe("2026-03-15T06:05");
		expect(getComputedStyle(departure!).textAlign).toBe("start");
		expect(getComputedStyle(arrival!).textAlign).toBe("end");
		expect(
			[...segment.querySelectorAll("[data-slot=flight-segment-meta] li")].map(
				(li) => li.textContent,
			),
		).toEqual(["Aerion 320neo", "Economy"]);
	});

	test("hides the drawn track and the airline mark from assistive technology", () => {
		let segment = mount(480);
		expect(
			segment.querySelector("[data-slot=flight-route-track]")?.getAttribute("aria-hidden"),
		).toBe("true");
		expect(
			segment.querySelector("[data-slot=flight-segment-mark]")?.getAttribute("aria-hidden"),
		).toBe("true");
	});

	test("reads the day badge as its label", () => {
		let segment = mount(480);
		let badge = segment.querySelector("[data-slot=flight-route-day-offset]")!;
		expect(badge.querySelector("[aria-hidden=true]")?.textContent).toBe("+1");
		expect(badge.textContent).toBe("+1 arrives the next day");
	});

	test("draws one dot per stop between the two ends", () => {
		let segment = mount(480);
		expect(segment.querySelectorAll("[data-slot=flight-route-stop]")).toHaveLength(1);
		let track = segment.querySelector<HTMLElement>("[data-slot=flight-route-track]")!;
		expect(track.getBoundingClientRect().width).toBeGreaterThan(40);
	});

	test("heads the leg with the airline when narrow and sets it beside the route when wide", () => {
		let narrow = mount(360);
		let carrier = narrow
			.querySelector("[data-slot=flight-segment-carrier]")!
			.getBoundingClientRect();
		let route = narrow.querySelector("[data-slot=flight-route]")!.getBoundingClientRect();
		expect(route.top).toBeGreaterThanOrEqual(carrier.bottom);
		mounted?.cleanup();
		document.body.replaceChildren();

		let wide = mount(720);
		carrier = wide.querySelector("[data-slot=flight-segment-carrier]")!.getBoundingClientRect();
		route = wide.querySelector("[data-slot=flight-route]")!.getBoundingClientRect();
		expect(route.left).toBeGreaterThanOrEqual(carrier.right);
		expect(route.top).toBeLessThan(carrier.bottom);
	});

	test("fits a 320px column without overflowing", () => {
		let segment = mount(320);
		expect(segment.scrollWidth).toBeLessThanOrEqual(320);
		let right = segment.getBoundingClientRect().right + 0.5;
		for (let part of segment.querySelectorAll("[data-slot^=flight-route-]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});
});

describe("FlightRoute", () => {
	test("draws a clear line for a nonstop flight", () => {
		let host = document.createElement("div");
		host.style.width = "300px";
		document.body.appendChild(host);
		mounted = render(
			<FlightRoute>
				<FlightRoute.End>
					<FlightRoute.Time>08:40</FlightRoute.Time>
				</FlightRoute.End>
				<FlightRoute.Path>
					<FlightRoute.Duration>2h 15m</FlightRoute.Duration>
					<FlightRoute.Track />
					<FlightRoute.Stops>Nonstop</FlightRoute.Stops>
				</FlightRoute.Path>
				<FlightRoute.End>
					<FlightRoute.Time>10:55</FlightRoute.Time>
				</FlightRoute.End>
			</FlightRoute>,
			{ container: host },
		);
		expect(host.querySelectorAll("[data-slot=flight-route-stop]")).toHaveLength(0);
		expect(host.querySelector("[data-slot=flight-route-stops]")?.textContent).toBe("Nonstop");
		expect(host.querySelector("[data-slot=flight-route-day-offset]")).toBeNull();
	});

	test("tones the stops label by the path's stop count, nonstop when read alone", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<div>
				<FlightRoute.Stops>Nonstop</FlightRoute.Stops>
				<FlightRoute.Path stops={0}>
					<FlightRoute.Stops>Nonstop</FlightRoute.Stops>
				</FlightRoute.Path>
				<FlightRoute.Path stops={2}>
					<FlightRoute.Stops>2 stops</FlightRoute.Stops>
				</FlightRoute.Path>
			</div>,
			{ container: host },
		);
		let [alone, nonstop, twoStops] = [
			...host.querySelectorAll<HTMLElement>("[data-slot=flight-route-stops]"),
		].map((label) => label.className);
		expect(alone).toBe(nonstop);
		expect(twoStops).not.toBe(nonstop);
	});

	test("keeps the arrival at the far edge when the path is left out", () => {
		let host = document.createElement("div");
		host.style.width = "300px";
		document.body.appendChild(host);
		mounted = render(
			<FlightRoute>
				<FlightRoute.End>
					<FlightRoute.Time>08:40</FlightRoute.Time>
				</FlightRoute.End>
				<FlightRoute.End>
					<FlightRoute.Time>10:55</FlightRoute.Time>
				</FlightRoute.End>
			</FlightRoute>,
			{ container: host },
		);
		let route = host.querySelector("[data-slot=flight-route]")!;
		let arrival = route.querySelectorAll("[data-slot=flight-route-time]")[1]!;
		expect(Math.round(arrival.getBoundingClientRect().right)).toBe(
			Math.round(route.getBoundingClientRect().right),
		);
	});
});

describe("FlightSegment parts", () => {
	test("sets the route full width when wide and the carrier is left out", () => {
		let host = document.createElement("div");
		host.style.width = "720px";
		document.body.appendChild(host);
		mounted = render(
			<FlightSegment>
				<OvernightRoute />
			</FlightSegment>,
			{ container: host },
		);
		let segment = host.querySelector("[data-slot=flight-segment]")!;
		let route = host.querySelector("[data-slot=flight-route]")!;
		expect(Math.round(route.getBoundingClientRect().left)).toBe(
			Math.round(segment.getBoundingClientRect().left),
		);
	});

	test("centres the airline on the mark when the flight number is left out", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(
			<FlightSegment.Carrier>
				<FlightSegment.Mark>
					<svg viewBox="0 0 10 10" />
				</FlightSegment.Mark>
				<FlightSegment.Airline>Larkwing Air</FlightSegment.Airline>
			</FlightSegment.Carrier>,
			{ container: host },
		);
		let mark = host.querySelector("[data-slot=flight-segment-mark]")!.getBoundingClientRect();
		let airline = host.querySelector("[data-slot=flight-segment-airline]")!.getBoundingClientRect();
		expect(Math.abs(mark.top + mark.height / 2 - (airline.top + airline.height / 2))).toBeLessThan(
			1,
		);
	});
});
