/**
 * Renders the basemap-free charts in a real browser: a plotting sheet whose pins fall at their
 * latitude and longitude as named links, and a route map of Lisbon whose three stops a street
 * apart keep their pins and labels clear of each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { PlottingChart } from "./plotting-chart.js";
import { RouteMap } from "./route-map.js";

import "../reset.css";
import "../theme.css";

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(width: number, node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** Lisbon's day stops, in the order travelled. */
const DAYS = [
	{ place: "Alfama", lng: -9.13, lat: 38.711 },
	{ place: "Tram 28", lng: -9.142, lat: 38.714 },
	{ place: "Sintra", lng: -9.38, lat: 38.8 },
	{ place: "Cascais", lng: -9.421, lat: 38.697 },
	{ place: "Bairro Alto", lng: -9.145, lat: 38.713 },
];

/** Whether two rectangles overlap by more than a pixel. */
function overlap(a: DOMRect, b: DOMRect): boolean {
	return (
		a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
	);
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("PlottingChart", () => {
	test("pins each place at its coordinates as a link named by its label", () => {
		let host = mount(
			800,
			<PlottingChart
				bounds={{ west: -20, east: 150, south: 30, north: 68 }}
				aria-label="Every journey"
			>
				<PlottingChart.Graticule />
				<PlottingChart.Course from={[4.48, 51.92]} to={[139.69, 35.68]} />
				<PlottingChart.Pin at={[4.48, 51.92]} shape="ring">
					Home
				</PlottingChart.Pin>
				<PlottingChart.Pin at={[139.69, 35.68]} href="/journeys/tokyo">
					Tokyo
				</PlottingChart.Pin>
				<PlottingChart.Pin at={[-9.14, 38.72]} href="/journeys/lisbon">
					Lisbon
				</PlottingChart.Pin>
				<PlottingChart.CompassRose />
			</PlottingChart>,
		);
		let svg = host.querySelector("svg")!;
		expect(svg.getAttribute("role")).toBe("group");
		expect(svg.getBoundingClientRect().width).toBeCloseTo(800, 0);
		let links = [...svg.querySelectorAll("a")];
		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/journeys/tokyo",
			"/journeys/lisbon",
		]);
		expect(links[0]!.textContent).toBe("Tokyo");
		let [tokyo, lisbon] = links.map((link) =>
			link.querySelector("circle")!.getBoundingClientRect(),
		);
		expect(tokyo!.left).toBeGreaterThan(lisbon!.left);
		expect(tokyo!.top).toBeGreaterThan(lisbon!.top);
		let labels = [...svg.querySelectorAll("[data-slot=plotting-chart-graticule] text")].map(
			(text) => text.textContent,
		);
		expect(labels).toContain("20°W");
		expect(labels).toContain("40°N");
		expect(svg.querySelector("[data-slot=plotting-chart-compass-rose]")).not.toBeNull();
	});
});

describe("RouteMap", () => {
	test("keeps Lisbon's clustered stops and their labels from covering each other", () => {
		let host = mount(
			420,
			<RouteMap
				items={DAYS}
				positionOf={(day) => [day.lng, day.lat]}
				labelOf={(day) => day.place.toUpperCase()}
				aria-label="Route of Lisbon by tram"
			>
				{(day, index) => (
					<RouteMap.Stop href={`#day-${index + 1}`} aria-label={`Day ${index + 1}, ${day.place}`}>
						{day.place.toUpperCase()}
					</RouteMap.Stop>
				)}
			</RouteMap>,
		);
		let stops = [...host.querySelectorAll("a[data-slot=route-map-stop]")];
		expect(stops.map((stop) => stop.getAttribute("href"))).toEqual([
			"#day-1",
			"#day-2",
			"#day-3",
			"#day-4",
			"#day-5",
		]);
		expect(stops[1]!.querySelector("text")!.textContent).toBe("2");
		let pins = stops.map((stop) => stop.querySelector(":scope > circle")!.getBoundingClientRect());
		let labels = stops.map((stop) =>
			stop.querySelector("[data-slot=route-map-label]")!.getBoundingClientRect(),
		);
		for (let a = 0; a < pins.length; a += 1) {
			for (let b = a + 1; b < pins.length; b += 1) {
				let [one, two] = [pins[a]!, pins[b]!];
				let distance = Math.hypot(one.x - two.x, one.y - two.y);
				expect(distance, `pins ${a} and ${b}`).toBeGreaterThanOrEqual(one.width - 4);
			}
		}
		for (let a = 0; a < labels.length; a += 1) {
			for (let b = 0; b < labels.length; b += 1) {
				if (b > a) expect(overlap(labels[a]!, labels[b]!), `labels ${a} and ${b}`).toBe(false);
				if (b !== a) expect(overlap(labels[a]!, pins[b]!), `label ${a}, pin ${b}`).toBe(false);
			}
		}
		expect(host.querySelectorAll("[data-slot=route-map-tether]").length).toBeGreaterThan(0);
	});

	test("fits a tall route to its own box, taller than it is wide", () => {
		let host = mount(
			300,
			<RouteMap
				items={[
					[0, 50],
					[0.1, 51],
				]}
				positionOf={(point) => [point[0]!, point[1]!]}
				aria-label="A line north"
			>
				{() => <RouteMap.Stop />}
			</RouteMap>,
		);
		let box = host.querySelector("svg")!.getBoundingClientRect();
		expect(box.height).toBeGreaterThan(box.width);
		expect(host.querySelectorAll("g[data-slot=route-map-stop]")).toHaveLength(2);
	});
});
