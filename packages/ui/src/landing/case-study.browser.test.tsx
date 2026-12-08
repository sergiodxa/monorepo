/**
 * Lays a {@link CaseStudy} out in a real browser: the plate crossing the whole band edge to
 * edge past the measured column, the title and the three facts on the twelve-column grid at
 * 1440, and everything stacked without overflow at 375.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { CaseStudy } from "./case-study.js";

import "../reset.css";
import "../theme.css";

/** Mounts a populated case study in a host `width` pixels wide and returns the host. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<CaseStudy>
			<CaseStudy.Head>
				<CaseStudy.Index>01</CaseStudy.Index>
				<CaseStudy.Client>Harbour Line</CaseStudy.Client>
				<CaseStudy.Meta>Transit · 2025</CaseStudy.Meta>
			</CaseStudy.Head>
			<CaseStudy.Plate aria-label="The departures board on pier 3" fill="rgb(10 20 30)">
				<svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
					<rect width="1600" height="700" fill="gray" />
				</svg>
			</CaseStudy.Plate>
			<CaseStudy.Title>A ferry timetable you read from the pier</CaseStudy.Title>
			<CaseStudy.Facts>
				<CaseStudy.Fact data-fact="problem">
					<CaseStudy.FactLabel>Problem</CaseStudy.FactLabel>
					<CaseStudy.FactBody>
						Riders missed connections they could not see coming.
					</CaseStudy.FactBody>
				</CaseStudy.Fact>
				<CaseStudy.Fact data-fact="built">
					<CaseStudy.FactLabel>What we built</CaseStudy.FactLabel>
					<CaseStudy.FactBody>
						A live board and a rider app sharing one timetable service.
					</CaseStudy.FactBody>
				</CaseStudy.Fact>
				<CaseStudy.Fact data-fact="result">
					<CaseStudy.FactLabel>Result</CaseStudy.FactLabel>
					<CaseStudy.FactBody>
						<CaseStudy.Figure>−31%</CaseStudy.Figure>
						<span>missed connections, first winter</span>
					</CaseStudy.FactBody>
				</CaseStudy.Fact>
			</CaseStudy.Facts>
		</CaseStudy>,
		{ container: host },
	);
	return host;
}

/** The element matching `selector` inside `root`, failing the test when it is missing. */
function find<T extends Element = HTMLElement>(root: Element, selector: string): T {
	let element = root.querySelector<T>(selector);
	if (!element) throw new Error(`missing ${selector}`);
	return element;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("CaseStudy", () => {
	test("runs the plate edge to edge across the band at 1440", () => {
		let host = mount(1440);
		let band = find(host, "section").getBoundingClientRect();
		let plate = find(host, '[data-slot="case-study-plate"]');
		let box = plate.getBoundingClientRect();

		expect(box.left).toBeCloseTo(band.left, 0);
		expect(box.width).toBeCloseTo(band.width, 0);
		expect(getComputedStyle(plate).backgroundColor).toBe("rgb(10, 20, 30)");
		expect(plate.getAttribute("role")).toBe("img");
		expect(plate.getAttribute("aria-label")).toBe("The departures board on pier 3");
	});

	test("sets the title and the three facts on one column line, side by side, at 1440", () => {
		let host = mount(1440);
		let title = find(host, "h2").getBoundingClientRect();
		let problem = find(host, '[data-fact="problem"]').getBoundingClientRect();
		let built = find(host, '[data-fact="built"]').getBoundingClientRect();
		let result = find(host, '[data-fact="result"]').getBoundingClientRect();
		let head = find(host, '[data-slot="case-study-head"]').getBoundingClientRect();

		expect(title.left).toBeGreaterThan(head.left + 100);
		expect(problem.left).toBeCloseTo(title.left, 0);
		expect(built.top).toBeCloseTo(problem.top, 0);
		expect(result.top).toBeCloseTo(problem.top, 0);
		expect(built.left).toBeGreaterThan(problem.right);
		expect(result.left).toBeGreaterThan(built.right);
		expect(built.width).toBeCloseTo(problem.width, 0);
	});

	test("stacks the facts and keeps the plate inside the band at 375", () => {
		let host = mount(375);
		let band = find(host, "section").getBoundingClientRect();
		let plate = find(host, '[data-slot="case-study-plate"]').getBoundingClientRect();
		let problem = find(host, '[data-fact="problem"]').getBoundingClientRect();
		let built = find(host, '[data-fact="built"]').getBoundingClientRect();

		expect(plate.width).toBeCloseTo(band.width, 0);
		expect(built.top).toBeGreaterThan(problem.bottom - 1);
		expect(host.scrollWidth).toBeLessThanOrEqual(375);
	});

	test("sets the result's figure over its label, and plain copy as one block", () => {
		let host = mount(1440);
		let figure = find(host, '[data-slot="case-study-figure"]').getBoundingClientRect();
		let label = find(host, '[data-fact="result"] dd > span:last-child').getBoundingClientRect();
		let body = getComputedStyle(find(host, '[data-fact="problem"] dd'));

		expect(label.top - figure.bottom).toBeCloseTo(8, 0);
		expect(body.display).toBe("block");
	});

	test("lays out a spread with only a head and a title", () => {
		let host = document.createElement("div");
		host.style.width = "1440px";
		document.body.appendChild(host);
		render(
			<CaseStudy>
				<CaseStudy.Head>
					<CaseStudy.Client>Harbour Line</CaseStudy.Client>
				</CaseStudy.Head>
				<CaseStudy.Title>A ferry timetable</CaseStudy.Title>
			</CaseStudy>,
			{ container: host },
		);

		expect(host.querySelector('[data-slot="case-study-plate"]')).toBeNull();
		expect(host.querySelector("dl")).toBeNull();
		expect(find(host, "h2").getBoundingClientRect().left).toBeGreaterThan(
			find(host, '[data-slot="case-study-head"]').getBoundingClientRect().left + 100,
		);
	});
});
