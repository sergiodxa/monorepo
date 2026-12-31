/**
 * Lays the {@link LandingHeader} chapter variants out in a real browser: a split header
 * puts its lead beside the title on the title's last line and stacks on a phone, a
 * statement mutes the title around its claim, and an action sits at the row's end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { facing, rightToLeft } from "../test/direction.js";

import { LandingHeader } from "./landing-header.js";
import { LogoCloud } from "./logo-cloud.js";

/** Mounts `node` in a host `width` pixels wide, with the heading ink set, and returns the host. */
function mount(node: JSX.Element, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	host.style.setProperty("--ui-neutral-fg-emphasis", "rgb(17, 17, 17)");
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** The element matching `selector` inside `root`, failing the test when it is missing. */
function find(root: Element, selector: string): HTMLElement {
	let element = root.querySelector<HTMLElement>(selector);
	if (!element) throw new Error(`missing ${selector}`);
	return element;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("LandingHeader split", () => {
	/** A split header with an eyebrow, a two-line title and a short lead. */
	function split(width: number): HTMLElement {
		return mount(
			<LandingHeader layout="split">
				<LandingHeader.Eyebrow>Observability</LandingHeader.Eyebrow>
				<LandingHeader.Title>Know what your functions did, and why</LandingHeader.Title>
				<LandingHeader.Description>Every request, traced.</LandingHeader.Description>
			</LandingHeader>,
			width,
		);
	}

	test("puts the lead beside the title, on the title's last line, at 1024px", () => {
		let host = split(1024);
		let title = find(host, "h2, h1, h3");
		let lead = find(host, "p");

		expect(lead.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().right);
		expect(
			Math.abs(lead.getBoundingClientRect().bottom - title.getBoundingClientRect().bottom),
		).toBeLessThan(16);
		expect(
			find(host, '[data-slot="eyebrow"], span').getBoundingClientRect().bottom,
		).toBeLessThanOrEqual(title.getBoundingClientRect().top);
	});

	test("keeps the eyebrow on the title when the lead runs taller than the title", () => {
		let host = mount(
			<LandingHeader layout="split">
				<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
				<LandingHeader.Title>Every note points at a line</LandingHeader.Title>
				<LandingHeader.Description>
					Margin transcribes the call, then writes notes that each end in a timestamp. Follow one
					and you land on the line it came from, so a note is checked in a click, not trusted on
					faith.
				</LandingHeader.Description>
			</LandingHeader>,
			1024,
		);
		let title = find(host, "h2, h1, h3");
		let eyebrow = find(host, '[data-slot="eyebrow"], span');
		let lead = find(host, "p");

		expect(lead.getBoundingClientRect().height).toBeGreaterThan(
			title.getBoundingClientRect().height * 2,
		);
		expect(title.getBoundingClientRect().top - eyebrow.getBoundingClientRect().bottom).toBeLessThan(
			16,
		);
		expect(
			Math.abs(lead.getBoundingClientRect().bottom - title.getBoundingClientRect().bottom),
		).toBeLessThan(16);
	});

	test("stacks the lead under the title on a phone", () => {
		let host = split(375);
		let title = find(host, "h2, h1, h3");
		let lead = find(host, "p");

		expect(lead.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			title.getBoundingClientRect().bottom,
		);
		expect(find(host, '[data-slot="eyebrow"], span').getBoundingClientRect().left).toBe(
			title.getBoundingClientRect().left,
		);
		expect(host.scrollWidth).toBeLessThanOrEqual(375);
	});
});

describe("LandingHeader centered", () => {
	test("centers each row of actions that wrap on a phone", () => {
		let host = mount(
			<LandingHeader layout="center">
				<LandingHeader.Title>Keep monitoring</LandingHeader.Title>
				<LandingHeader.Actions>
					<a href="/start" style={{ inlineSize: "240px" }}>
						Start
					</a>
					<a href="/pricing" style={{ inlineSize: "120px" }}>
						Pricing
					</a>
				</LandingHeader.Actions>
			</LandingHeader>,
			320,
		);
		let middle = host.getBoundingClientRect().left + 160;
		let rows = ["/start", "/pricing"].map((href) =>
			find(host, `a[href="${href}"]`).getBoundingClientRect(),
		);

		expect(rows[1]!.top).toBeGreaterThan(rows[0]!.top);
		for (let row of rows) expect(row.left + row.width / 2).toBeCloseTo(middle, 0);
	});
});

describe("LandingHeader statement and subtitle", () => {
	test("mutes the title around its strong claim and sets the subtitle at title size", () => {
		let host = mount(
			<LandingHeader>
				<LandingHeader.Title tone="statement">
					<strong>Linear is built for speed.</strong>
					Every interaction under 50ms.
					<LandingHeader.Subtitle>The rest, in grey.</LandingHeader.Subtitle>
				</LandingHeader.Title>
			</LandingHeader>,
			1024,
		);
		let statement = find(host, '[data-slot="landing-header-statement"]');
		let subtitle = find(host, '[data-slot="landing-header-subtitle"]');
		let heading = statement.parentElement!;

		expect(getComputedStyle(find(statement, "strong")).color).toBe("rgb(17, 17, 17)");
		expect(getComputedStyle(statement).color).not.toBe("rgb(17, 17, 17)");
		expect(getComputedStyle(subtitle).fontSize).toBe(getComputedStyle(heading).fontSize);
		expect(getComputedStyle(subtitle).display).toBe("block");
	});
});

describe("LandingHeader action", () => {
	test("sets the action at the row's end on the title's last line, and wraps it under on a phone", () => {
		let wide = mount(
			<LandingHeader>
				<LandingHeader.Title>Flagship training</LandingHeader.Title>
				<LandingHeader.Action>
					<a href="/courses">See all</a>
				</LandingHeader.Action>
			</LandingHeader>,
			1024,
		);
		let action = find(wide, '[data-slot="landing-header-action"]');
		let title = find(wide, "h2, h1, h3");

		expect(Math.round(action.getBoundingClientRect().right)).toBe(
			Math.round(wide.getBoundingClientRect().right),
		);
		expect(
			Math.abs(action.getBoundingClientRect().bottom - title.getBoundingClientRect().bottom),
		).toBeLessThan(2);

		document.body.replaceChildren();
		let narrow = mount(
			<LandingHeader>
				<LandingHeader.Title>Flagship training for every team</LandingHeader.Title>
				<LandingHeader.Action>
					<a href="/courses">See all of the courses</a>
				</LandingHeader.Action>
			</LandingHeader>,
			320,
		);
		expect(
			find(narrow, '[data-slot="landing-header-action"]').getBoundingClientRect().top,
		).toBeGreaterThanOrEqual(find(narrow, "h2, h1, h3").getBoundingClientRect().bottom);
	});
});

describe("LandingHeader.Proof centered", () => {
	/** A centered header whose proof holds `proof`. */
	function centered(proof: JSX.Element): HTMLElement {
		return mount(
			<LandingHeader layout="center">
				<LandingHeader.Title>Know it is down first</LandingHeader.Title>
				<LandingHeader.Proof>{proof}</LandingHeader.Proof>
			</LandingHeader>,
			900,
		);
	}

	test("gives a wall that measures its own container the header's width", () => {
		let host = centered(
			<LogoCloud>
				<LogoCloud.Marks>
					<svg viewBox="0 0 80 24" role="img" aria-label="Halcyon" />
					<svg viewBox="0 0 80 24" role="img" aria-label="Meridian" />
				</LogoCloud.Marks>
			</LogoCloud>,
		);
		let cloud = find(host, '[data-slot="logo-cloud"]').getBoundingClientRect();

		expect(cloud.width).toBe(900);
		for (let mark of host.querySelectorAll("svg")) {
			let box = mark.getBoundingClientRect();
			expect(box.width).toBeGreaterThan(0);
			expect(box.left).toBeGreaterThanOrEqual(cloud.left);
			expect(box.right).toBeLessThanOrEqual(cloud.right);
		}
	});

	test("shrinks to other content and centers it", () => {
		let host = centered(<div style="width: 200px; height: 20px" data-proof="" />);
		let proof = find(host, "[data-proof]").getBoundingClientRect();
		let box = host.getBoundingClientRect();

		expect(proof.left - box.left).toBeCloseTo(box.right - proof.right, 0);
	});
});

describe("LandingHeader.Eyebrow right to left", () => {
	test("points a linked eyebrow's arrow left and nudges it left on hover", async () => {
		rightToLeft();
		let host = mount(
			<LandingHeader>
				<LandingHeader.Eyebrow href="/news">Read the news</LandingHeader.Eyebrow>
				<LandingHeader.Title>Title</LandingHeader.Title>
			</LandingHeader>,
			600,
		);
		let arrow = find(host, '[data-slot="eyebrow-arrow"]');

		expect(facing(arrow, "right")).toBe("left");
		await userEvent.hover(arrow.closest("a")!);
		await expect.poll(() => getComputedStyle(arrow).translate).toBe("-2px");
	});
});
