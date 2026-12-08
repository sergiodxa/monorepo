/**
 * Renders `BoardingPass` and `PassCode` in a real browser: the code art is the same for the same
 * data and differs for other data, it carries three finder squares and a spoken name, every field
 * shows under its caption, and the pass fits a 320px column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { BoardingPass, PassCode } from "./boarding-pass.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult[] = [];

afterEach(() => {
	for (let result of mounted) result.cleanup();
	mounted = [];
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width = 400): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted.push(render(node, { container: host }));
	return host;
}

/** The path data of the code art drawn for `code`. */
function modules(code: string): string {
	let host = mount(<PassCode code={code} label={`Code ${code}`} />);
	return host.querySelector("[data-slot=pass-code-modules]")?.getAttribute("d") ?? "";
}

/** A pass from Marrow Bay to Vellis in a host `width` pixels wide. */
function pass(width: number): HTMLElement {
	return mount(
		<BoardingPass aria-label="Boarding pass, MRW to VLS">
			<BoardingPass.Main>
				<BoardingPass.Band>
					<BoardingPass.Mark>
						<svg viewBox="0 0 10 10" />
					</BoardingPass.Mark>
					Larkwing Air
				</BoardingPass.Band>
				<BoardingPass.Route>
					<BoardingPass.Place label="From">
						<BoardingPass.Code>MRW</BoardingPass.Code>
						<BoardingPass.City>Marrow Bay</BoardingPass.City>
						<BoardingPass.Time>08:40</BoardingPass.Time>
					</BoardingPass.Place>
					<BoardingPass.Place label="To">
						<BoardingPass.Code>VLS</BoardingPass.Code>
						<BoardingPass.City>Vellis</BoardingPass.City>
						<BoardingPass.Time>11:05</BoardingPass.Time>
					</BoardingPass.Place>
				</BoardingPass.Route>
				<BoardingPass.Fields>
					<BoardingPass.Field field="passenger" wide>
						<BoardingPass.FieldLabel>Passenger</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>Ana Ortiz</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="flight">
						<BoardingPass.FieldLabel>Flight</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>LK 482</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="date">
						<BoardingPass.FieldLabel>Date</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>14 Mar</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="boards">
						<BoardingPass.FieldLabel>Boards</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>08:05</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="gate" large>
						<BoardingPass.FieldLabel>Gate</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>B12</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="seat" large>
						<BoardingPass.FieldLabel>Seat</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>14C</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="zone" large>
						<BoardingPass.FieldLabel>Zone</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>3</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="cabin">
						<BoardingPass.FieldLabel>Cabin</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>Economy</BoardingPass.FieldValue>
					</BoardingPass.Field>
					<BoardingPass.Field field="confirmation">
						<BoardingPass.FieldLabel>Confirmation</BoardingPass.FieldLabel>
						<BoardingPass.FieldValue>K7Q2XR</BoardingPass.FieldValue>
					</BoardingPass.Field>
				</BoardingPass.Fields>
			</BoardingPass.Main>
			<BoardingPass.Stub>
				<PassCode code="LK482|K7Q2XR|14C" label="Boarding code for confirmation K7Q2XR" />
			</BoardingPass.Stub>
		</BoardingPass>,
		width,
	);
}

describe("PassCode", () => {
	test("draws the same pattern for the same data and another for other data", () => {
		let first = modules("LK482|K7Q2XR|14C");
		expect(first.length).toBeGreaterThan(100);
		expect(modules("LK482|K7Q2XR|14C")).toBe(first);
		expect(modules("LK482|K7Q2XR|14D")).not.toBe(first);
	});

	test("carries three finder squares in the corners and names the image", () => {
		let host = mount(<PassCode code="ABC" label="Boarding code for confirmation ABC" />);
		let svg = host.querySelector("svg")!;
		expect(svg.getAttribute("role")).toBe("img");
		expect(svg.getAttribute("aria-label")).toBe("Boarding code for confirmation ABC");
		let finders = [...svg.querySelectorAll("[data-slot=pass-code-finder]")].map((finder) =>
			finder.getAttribute("transform"),
		);
		expect(finders).toEqual(["translate(2 2)", "translate(20 2)", "translate(2 20)"]);
		let box = svg.getBoundingClientRect();
		expect(Math.round(box.width)).toBe(Math.round(box.height));
	});
});

describe("BoardingPass", () => {
	test("is an article named by its label showing every field under its caption", () => {
		let host = pass(400);
		let article = host.querySelector("article")!;
		expect(article.getAttribute("aria-label")).toBe("Boarding pass, MRW to VLS");
		let fields = Object.fromEntries(
			[...article.querySelectorAll("[data-field]")].map((field) => [
				field.querySelector("dt")?.textContent,
				field.querySelector("dd")?.textContent,
			]),
		);
		expect(fields).toEqual({
			Passenger: "Ana Ortiz",
			Flight: "LK 482",
			Date: "14 Mar",
			Boards: "08:05",
			Gate: "B12",
			Seat: "14C",
			Zone: "3",
			Cabin: "Economy",
			Confirmation: "K7Q2XR",
		});
		expect(article.querySelector("[data-slot=boarding-pass-band]")?.textContent).toBe(
			"Larkwing Air",
		);
		let [from, to] = article.querySelectorAll<HTMLElement>("[data-slot=boarding-pass-place]");
		expect(from?.textContent).toBe("From MRWMarrow Bay08:40");
		expect(to?.textContent).toBe("To VLSVellis11:05");
		expect(getComputedStyle(from!).textAlign).toBe("start");
		expect(getComputedStyle(to!).textAlign).toBe("end");
		expect(article.querySelector("svg[role=img]")?.getAttribute("aria-label")).toBe(
			"Boarding code for confirmation K7Q2XR",
		);
	});

	test("sets the codes either side of the plane and the tear between the parts", () => {
		let host = pass(400);
		let [fromPlace, toPlace] = host.querySelectorAll("[data-slot=boarding-pass-place]");
		let from = fromPlace!.getBoundingClientRect();
		let plane = host.querySelector("[data-slot=boarding-pass-plane]")!.getBoundingClientRect();
		let to = toPlace!.getBoundingClientRect();
		expect(from.right).toBeLessThanOrEqual(plane.left);
		expect(plane.right).toBeLessThanOrEqual(to.left);
		let main = host.querySelector("[data-slot=boarding-pass-main]")!.getBoundingClientRect();
		let tear = host.querySelector("[data-slot=boarding-pass-tear]")!.getBoundingClientRect();
		let code = host.querySelector("svg[role=img]")!.getBoundingClientRect();
		expect(tear.top).toBeGreaterThanOrEqual(main.bottom - 0.5);
		expect(code.top).toBeGreaterThan(tear.top);
		let stub = host.querySelector("[data-slot=boarding-pass-stub]")!.getBoundingClientRect();
		expect(code.width).toBeCloseTo(Math.min(stub.width * 0.6, 144), 0);
	});

	test("fits a 320px column without overflowing", () => {
		let host = pass(320);
		let article = host.querySelector<HTMLElement>("article")!;
		expect(article.getBoundingClientRect().width).toBeLessThanOrEqual(320);
		expect(article.scrollWidth).toBeLessThanOrEqual(320);
		for (let field of article.querySelectorAll("[data-field]")) {
			expect(field.getBoundingClientRect().right).toBeLessThanOrEqual(
				article.getBoundingClientRect().right + 0.5,
			);
		}
	});

	test("draws a field alone at its regular size and a large one a step up", () => {
		let host = mount(
			<dl>
				<BoardingPass.Field>
					<BoardingPass.FieldValue>Economy</BoardingPass.FieldValue>
				</BoardingPass.Field>
				<BoardingPass.Field large>
					<BoardingPass.FieldValue>B12</BoardingPass.FieldValue>
				</BoardingPass.Field>
				<BoardingPass.FieldValue>Bare</BoardingPass.FieldValue>
			</dl>,
		);
		let [plain, large, bare] = [...host.querySelectorAll("dd")].map(
			(value) => getComputedStyle(value).fontSize,
		);
		expect(plain).toBe("15px");
		expect(large).toBe("20px");
		expect(bare).toBe("15px");
	});

	test("keeps the plane between the places when the route has one place", () => {
		let host = mount(
			<BoardingPass.Route>
				<BoardingPass.Place>
					<BoardingPass.Code>MRW</BoardingPass.Code>
				</BoardingPass.Place>
			</BoardingPass.Route>,
		);
		let place = host.querySelector("[data-slot=boarding-pass-place]")!.getBoundingClientRect();
		let plane = host.querySelector("[data-slot=boarding-pass-plane]")!.getBoundingClientRect();
		expect(place.right).toBeLessThanOrEqual(plane.left);
	});
});
