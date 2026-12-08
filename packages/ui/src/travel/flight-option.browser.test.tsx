/**
 * Renders `FlightOption` in a real browser: a round trip reads as two journeys, the price and
 * action sit under them in a narrow column and beside them in a wide one, a featured row is
 * ringed, and the row fits 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { FlightOption } from "./flight-option.js";
import { FlightRoute } from "./flight-segment.js";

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
 * A compact route between two airports with its stops, as a results row draws it.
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
					<FlightRoute.Stops>{stops === 0 ? "Nonstop" : `${stops} stop`}</FlightRoute.Stops>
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

/** Mounts a round-trip result row `width` pixels wide and returns its article. */
function mount(width: number, featured?: boolean): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<form action="/book">
			<FlightOption aria-label="Larkwing Air, $412" featured={featured}>
				<FlightOption.Badges>
					<span>Cheapest</span>
				</FlightOption.Badges>
				<FlightOption.Journeys>
					<FlightOption.Journey>
						<FlightOption.Carrier>
							<FlightOption.Airline>Larkwing Air</FlightOption.Airline>
						</FlightOption.Carrier>
						<Route from="MRW" departs="08:40" to="VLS" lands="10:55" duration="2h 15m" />
					</FlightOption.Journey>
					<FlightOption.Journey>
						<FlightOption.Carrier>
							<FlightOption.Airline>Larkwing Air</FlightOption.Airline>
						</FlightOption.Carrier>
						<Route from="VLS" departs="22:10" to="MRW" lands="06:05" duration="7h 55m" stops={1} />
					</FlightOption.Journey>
				</FlightOption.Journeys>
				<FlightOption.Price>
					<FlightOption.Amount>$412</FlightOption.Amount>
					<FlightOption.PriceDetail>Round trip per person</FlightOption.PriceDetail>
					<FlightOption.Action>
						<button type="submit" name="option" value="lw-214">
							Select
						</button>
					</FlightOption.Action>
				</FlightOption.Price>
			</FlightOption>
		</form>,
		{ container: host },
	);
	return host.querySelector("article")!;
}

describe("FlightOption", () => {
	test("is a named article holding one journey per direction", () => {
		let row = mount(640);
		expect(row.getAttribute("aria-label")).toBe("Larkwing Air, $412");
		let journeys = row.querySelectorAll("[data-slot=flight-option-journey]");
		expect(journeys).toHaveLength(2);
		expect(journeys[1]!.querySelectorAll("[data-slot=flight-route-stop]")).toHaveLength(1);
		expect(row.querySelector("[data-slot=flight-option-amount]")?.textContent).toBe("$412");
	});

	test("submits its action with no script", () => {
		let row = mount(640);
		let form = row.closest("form")!;
		let submitted: FormData | undefined;
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			submitted = new FormData(form, (event as SubmitEvent).submitter);
		});
		row.querySelector<HTMLButtonElement>("button")!.click();
		expect(submitted?.get("option")).toBe("lw-214");
	});

	test("puts the price under the journeys when narrow and beside them when wide", () => {
		let narrow = mount(380);
		let journeys = narrow
			.querySelector("[data-slot=flight-option-journeys]")!
			.getBoundingClientRect();
		let price = narrow.querySelector("[data-slot=flight-option-price]")!.getBoundingClientRect();
		expect(price.top).toBeGreaterThanOrEqual(journeys.bottom - 0.5);
		mounted?.cleanup();
		document.body.replaceChildren();

		let wide = mount(720);
		journeys = wide.querySelector("[data-slot=flight-option-journeys]")!.getBoundingClientRect();
		price = wide.querySelector("[data-slot=flight-option-price]")!.getBoundingClientRect();
		expect(price.left).toBeGreaterThanOrEqual(journeys.right - 0.5);
	});

	test("rings a featured row in the brand colour", () => {
		let plain = getComputedStyle(mount(640)).boxShadow;
		mounted?.cleanup();
		document.body.replaceChildren();
		let featured = mount(640, true);
		expect(featured.dataset.featured).toBe("");
		expect(getComputedStyle(featured).boxShadow).not.toBe(plain);
	});

	test("fits a 320px column without overflowing", () => {
		let row = mount(320);
		expect(row.scrollWidth).toBeLessThanOrEqual(320);
		let right = row.getBoundingClientRect().right + 0.5;
		for (let part of row.querySelectorAll("[data-slot]")) {
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right);
		}
	});

	test("sets the price beside the first line when badges and details are left out", () => {
		let host = document.createElement("div");
		host.style.width = "720px";
		document.body.appendChild(host);
		mounted = render(
			<FlightOption>
				<FlightOption.Journeys>
					<FlightOption.Journey>
						<Route from="MRW" departs="08:40" to="VLS" lands="10:55" duration="2h 15m" />
					</FlightOption.Journey>
				</FlightOption.Journeys>
				<FlightOption.Price>
					<FlightOption.Amount>$412</FlightOption.Amount>
				</FlightOption.Price>
			</FlightOption>,
			{ container: host },
		);
		let row = host.querySelector("article")!;
		let journeys = row.querySelector("[data-slot=flight-option-journeys]")!.getBoundingClientRect();
		let price = row.querySelector("[data-slot=flight-option-price]")!.getBoundingClientRect();
		expect(price.top).toBe(journeys.top);
		expect(price.bottom).toBe(journeys.bottom);
		expect(row.querySelector("[data-slot=flight-option-badges]")).toBeNull();
	});

	test("lays details across the foot of a wide row", () => {
		let host = document.createElement("div");
		host.style.width = "720px";
		document.body.appendChild(host);
		mounted = render(
			<FlightOption>
				<FlightOption.Journeys>
					<FlightOption.Journey>Outbound</FlightOption.Journey>
				</FlightOption.Journeys>
				<FlightOption.Price>
					<FlightOption.Amount>$412</FlightOption.Amount>
				</FlightOption.Price>
				<FlightOption.Details>Legs</FlightOption.Details>
			</FlightOption>,
			{ container: host },
		);
		let row = host.querySelector("article")!.getBoundingClientRect();
		let details = host.querySelector("[data-slot=flight-option-details]")!.getBoundingClientRect();
		let price = host.querySelector("[data-slot=flight-option-price]")!.getBoundingClientRect();
		expect(Math.round(details.width)).toBe(Math.round(row.width - 2));
		expect(details.top).toBeGreaterThanOrEqual(price.bottom);
	});
});
