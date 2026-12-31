/**
 * Lays a {@link Curriculum} out in a real browser: parts side by side at 1280 and stacked at
 * 375 or under `layout="stack"`, lesson rows at least 44px tall whose number, title and meta
 * share a baseline while a long title wraps, and lessons that open and close on a summary click.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { facing, rightToLeft } from "../test/direction.js";

import { Curriculum } from "./curriculum.js";

import "../reset.css";
import "../theme.css";

/** A title long enough to wrap in a phone column. */
const LONG_TITLE = "Vertical rhythm, baseline grids and the measure of a comfortable line of text";

/** A static lesson row with its number, title and meta. */
function lesson(number: string, title: string, meta: string) {
	return (
		<Curriculum.Lesson>
			<Curriculum.Row>
				<Curriculum.Number>{number}</Curriculum.Number>
				<Curriculum.Title>{title}</Curriculum.Title>
				<Curriculum.Meta>{meta}</Curriculum.Meta>
			</Curriculum.Row>
		</Curriculum.Lesson>
	);
}

/** Mounts a three-part curriculum in a host `width` pixels wide and returns the host. */
function mount(width: number, layout?: Curriculum.Layout): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<Curriculum layout={layout}>
			<p data-testid="summary">12 chapters · 286 pages</p>
			<Curriculum.Parts>
				<Curriculum.Part>
					<Curriculum.PartHeader>
						<Curriculum.PartTitle>Foundations</Curriculum.PartTitle>
						<Curriculum.PartMeta>4 chapters · 86 pages</Curriculum.PartMeta>
					</Curriculum.PartHeader>
					<Curriculum.Lessons>
						<Curriculum.Lesson expandable>
							<Curriculum.Row>
								<Curriculum.Number>01</Curriculum.Number>
								<Curriculum.Title>
									Why type is code<Curriculum.Badge>Free</Curriculum.Badge>
								</Curriculum.Title>
								<Curriculum.Meta>18 pages</Curriculum.Meta>
							</Curriculum.Row>
							<Curriculum.Body>
								<ul>
									<li>Glyphs, fonts and files</li>
								</ul>
							</Curriculum.Body>
						</Curriculum.Lesson>
						<Curriculum.Lesson expandable>
							<Curriculum.Row>
								<Curriculum.Number>02</Curriculum.Number>
								<Curriculum.Title>{LONG_TITLE}</Curriculum.Title>
								<Curriculum.Meta>112 pages</Curriculum.Meta>
							</Curriculum.Row>
							<Curriculum.Body>
								<p>Subtopics</p>
							</Curriculum.Body>
						</Curriculum.Lesson>
						{lesson("03", "Static row", "9 pages")}
					</Curriculum.Lessons>
				</Curriculum.Part>
				<Curriculum.Part>
					<Curriculum.PartHeader>
						<Curriculum.PartTitle>Systems</Curriculum.PartTitle>
						<Curriculum.PartMeta>4 chapters · 104 pages</Curriculum.PartMeta>
					</Curriculum.PartHeader>
					<Curriculum.Lessons>{lesson("04", "Scales", "22 pages")}</Curriculum.Lessons>
				</Curriculum.Part>
				<Curriculum.Part>
					<Curriculum.PartHeader>
						<Curriculum.PartTitle>Shipping</Curriculum.PartTitle>
						<Curriculum.PartMeta>4 chapters · 96 pages</Curriculum.PartMeta>
					</Curriculum.PartHeader>
					<Curriculum.Lessons>{lesson("08", "Variable fonts", "20 pages")}</Curriculum.Lessons>
				</Curriculum.Part>
			</Curriculum.Parts>
		</Curriculum>,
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

/** The first-line baseline of `element`, read from a zero-size inline-block probe. */
function baseline(element: HTMLElement): number {
	let probe = document.createElement("i");
	probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
	element.insertBefore(probe, element.firstChild);
	let bottom = probe.getBoundingClientRect().bottom;
	probe.remove();
	return bottom;
}

/** The tops of every part, rounded. */
function partTops(host: HTMLElement): number[] {
	return [...host.querySelectorAll('[data-slot="curriculum-part"]')].map((part) =>
		Math.round(part.getBoundingClientRect().top),
	);
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("Curriculum", () => {
	test("puts parts side by side at 1280 under the summary", () => {
		let host = mount(1280);
		let tops = partTops(host);
		expect(new Set(tops).size).toBe(1);
		expect(find(host, '[data-testid="summary"]').getBoundingClientRect().bottom).toBeLessThan(
			tops[0]!,
		);
		expect(host.scrollWidth).toBeLessThanOrEqual(1280);
	});

	test("stacks parts at 1280 under layout stack, and at 375 by default", () => {
		for (let host of [mount(1280, "stack"), mount(375)]) {
			let tops = partTops(host);
			expect(tops[1]!).toBeGreaterThan(tops[0]!);
			expect(tops[2]!).toBeGreaterThan(tops[1]!);
		}
	});

	test.each([375, 1280])("aligns number, title and meta on one baseline at %ipx", (width) => {
		let host = mount(width);
		expect(host.scrollWidth).toBeLessThanOrEqual(width);

		for (let row of host.querySelectorAll<HTMLElement>('[data-slot="curriculum-lesson-row"]')) {
			let box = row.getBoundingClientRect();
			expect(box.height).toBeGreaterThanOrEqual(44);

			let number = find(row, '[data-slot="curriculum-lesson-number"]');
			let title = find(row, '[data-slot="curriculum-lesson-title"]');
			let meta = find(row, '[data-slot="curriculum-lesson-meta"]');
			let line = baseline(title);
			expect(Math.abs(baseline(number) - line)).toBeLessThanOrEqual(1);
			expect(Math.abs(baseline(meta) - line)).toBeLessThanOrEqual(1);
			expect(meta.getBoundingClientRect().right).toBeLessThanOrEqual(box.right + 0.5);
			expect(title.getBoundingClientRect().right).toBeLessThanOrEqual(
				meta.getBoundingClientRect().left,
			);
		}

		let numbers = [...host.querySelectorAll('[data-slot="curriculum-lesson-number"]')].map(
			(number) => Math.round(number.getBoundingClientRect().left),
		);
		let firstPart = numbers.slice(0, 3);
		expect(new Set(firstPart).size).toBe(1);
	});

	test("wraps a long title at 375 and keeps its meta in the row", () => {
		let host = mount(375);
		let row = host.querySelectorAll<HTMLElement>('[data-slot="curriculum-lesson-row"]')[1]!;
		let title = find(row, '[data-slot="curriculum-lesson-title"]');
		expect(title.getBoundingClientRect().height).toBeGreaterThan(30);
		expect(find(row, '[data-slot="curriculum-lesson-meta"]').textContent).toBe("112 pages");
	});

	test("opens and closes a lesson from its summary, turning the chevron", async () => {
		let host = mount(375);
		let details = find<HTMLDetailsElement>(host, "details");
		let summary = find(details, "summary");
		let body = find(details, '[data-slot="curriculum-lesson-body"]');
		let chevron = find(summary, '[data-slot="curriculum-lesson-chevron"] svg');

		expect(details.open).toBe(false);
		expect(body.checkVisibility()).toBe(false);

		summary.click();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		for (let animation of document.getAnimations()) animation.finish();
		expect(details.open).toBe(true);
		expect(body.checkVisibility()).toBe(true);
		expect(getComputedStyle(chevron).rotate).toBe("90deg");
		let bodyStart =
			body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingInlineStart);
		expect(bodyStart).toBeCloseTo(
			find(summary, '[data-slot="curriculum-lesson-title"]').getBoundingClientRect().left,
			0,
		);

		summary.click();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(details.open).toBe(false);
		expect(body.checkVisibility()).toBe(false);
	});

	test("renders a lesson that does not expand as a static row with no chevron", () => {
		let host = mount(1280);
		let rows = host.querySelectorAll('[data-slot="curriculum-lesson"]');
		let staticRow = rows[2]!;
		expect(staticRow.querySelector("details")).toBeNull();
		expect(staticRow.querySelector('[data-slot="curriculum-lesson-chevron"] svg')).toBeNull();
		expect(find(rows[0]!, '[data-slot="curriculum-lesson-badge"]').textContent).toBe("Free");
	});

	test("lays a row's cells on their tracks whatever order they are written in", () => {
		let host = document.createElement("div");
		host.style.width = "600px";
		document.body.appendChild(host);
		render(
			<Curriculum.Lessons>
				<Curriculum.Lesson>
					<Curriculum.Row>
						<Curriculum.Meta>9 pages</Curriculum.Meta>
						<Curriculum.Title>Reordered</Curriculum.Title>
						<Curriculum.Number>05</Curriculum.Number>
					</Curriculum.Row>
				</Curriculum.Lesson>
			</Curriculum.Lessons>,
			{ container: host },
		);
		let left = (slot: string) =>
			find(host, `[data-slot="curriculum-lesson-${slot}"]`).getBoundingClientRect().left;

		expect(left("number")).toBeLessThan(left("title"));
		expect(left("title")).toBeLessThan(left("meta"));
		expect(host.querySelector("summary")).toBeNull();
	});
});

describe("Curriculum right to left", () => {
	test("points a closed lesson's chevron left and an open one's down", () => {
		rightToLeft();
		let host = mount(1280);
		let chevron = find<SVGElement>(host, '[data-slot="curriculum-lesson-chevron"] > svg');
		chevron.style.transition = "none";
		let lesson = chevron.closest("details")!;

		lesson.open = false;
		expect(facing(chevron, "right")).toBe("left");
		lesson.open = true;
		expect(facing(chevron, "right")).toBe("down");
	});
});
