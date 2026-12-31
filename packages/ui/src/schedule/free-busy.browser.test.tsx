/**
 * Holds the free/busy grid to its contract in a real browser: busy blocks sit at their minutes
 * on the track, slot bands cross every row, the selected slot is marked, the names stay in view
 * while the tracks scroll, each row is summarized for assistive tech, and a phone's page stays put.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterAll, afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import type { FreeBusy as FreeBusyTypes } from "./free-busy.js";

import { FreeBusy } from "./free-busy.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

afterAll(async () => {
	await page.viewport(414, 896);
});

/** Every hour from 8:00 to 19:00. */
const HOURS: FreeBusyTypes.Hour[] = Array.from({ length: 12 }, (_, index) => ({
	minute: (8 + index) * 60,
	label: `${8 + index}:00`,
}));

/** A teammate as the app stores one; the grid reads only what the row parts are given. */
interface Teammate {
	id: string;
	name: string;
	detail?: string;
	busy: FreeBusyTypes.Busy[];
	outside?: FreeBusyTypes.Range[];
}

/** Three people: one busy twice, one with a titled tentative block, one free. */
const PEOPLE: Teammate[] = [
	{
		id: "ana",
		name: "Ana",
		detail: "Lisbon · 2:00 PM local",
		busy: [
			{ start: 780, end: 870 },
			{ start: 540, end: 600 },
		],
		outside: [{ start: 1020, end: 1140 }],
	},
	{ id: "bo", name: "Bo", busy: [{ start: 660, end: 720, title: "Lunch", tentative: true }] },
	{ id: "cy", name: "Cy", busy: [] },
];

/** Two suggestions, the second chosen. */
const SLOTS: FreeBusyTypes.Slot[] = [
	{ start: 600, end: 630, label: "10:00", href: "#ten" },
	{ start: 900, end: 960, label: "15:00", href: "#three", selected: true },
];

/** The rows' strings. */
const LABELS: FreeBusyTypes.Labels = { busy: "Busy {times}", free: "Free all day" };

/** Draws one teammate's row from the grid's parts. */
function drawPerson(person: Teammate) {
	return (
		<FreeBusy.Person
			key={person.id}
			data-id={person.id}
			busy={person.busy}
			outside={person.outside}
		>
			<FreeBusy.Name>{person.name}</FreeBusy.Name>
			{person.detail === undefined ? null : <FreeBusy.Detail>{person.detail}</FreeBusy.Detail>}
		</FreeBusy.Person>
	);
}

/** Mounts the grid in a box of the given width and returns its scroller. */
function mount(width = "60rem"): HTMLElement {
	mounted = render(
		<div style={`inline-size: ${width}; --ui-brand-bg-solid: rgb(0, 90, 200)`}>
			<FreeBusy
				label="Availability"
				start={480}
				end={1140}
				hours={HOURS}
				items={PEOPLE}
				slots={SLOTS}
				now={630}
				labels={LABELS}
			>
				{drawPerson}
			</FreeBusy>
		</div>,
	);
	return mounted.container.querySelector<HTMLElement>('[data-slot="free-busy"]')!;
}

describe("FreeBusy", () => {
	test("places a busy block at its minutes as a share of the track", () => {
		let grid = mount();
		let track = grid.querySelector<HTMLElement>('[data-slot="free-busy-person"][data-id="ana"]')!
			.nextElementSibling as HTMLElement;
		let block = track.querySelector<HTMLElement>('[data-start="540"]')!.getBoundingClientRect();
		let box = track.getBoundingClientRect();
		expect(block.left - box.left).toBeCloseTo((box.width * 60) / 660, 0);
		expect(block.width).toBeCloseTo((box.width * 60) / 660, 0);
	});

	test("draws each slot band from the first row to the last", () => {
		let grid = mount();
		let tracks = [...grid.querySelectorAll<HTMLElement>('[data-slot="free-busy-track"]')];
		let first = tracks[0]!.getBoundingClientRect();
		let last = tracks.at(-1)!.getBoundingClientRect();
		let band = grid
			.querySelector<HTMLElement>('[data-slot="free-busy-band"]')!
			.getBoundingClientRect();
		expect(band.top).toBeLessThanOrEqual(first.top);
		expect(last.bottom - band.bottom).toBeCloseTo(4, 0);
		expect(band.left - first.left).toBeCloseTo((first.width * 120) / 660, 0);
	});

	test.each(["ltr", "rtl"])("holds each slot's label inside its band in %s", (dir) => {
		if (dir === "rtl") rightToLeft();
		let grid = mount();
		let bands = [...grid.querySelectorAll('[data-slot="free-busy-band"]')];
		let labels = [...grid.querySelectorAll('[data-slot="free-busy-slot"]')];
		let row = grid.querySelector('[data-slot="free-busy-slots"]')!.getBoundingClientRect();
		let radius = (element: Element) =>
			Number.parseFloat(getComputedStyle(element).borderTopLeftRadius);
		expect(labels).toHaveLength(bands.length);
		for (let [index, label] of labels.entries()) {
			let band = bands[index]!;
			let inner = label.getBoundingClientRect();
			let outer = band.getBoundingClientRect();
			let box = label.parentElement!.getBoundingClientRect();
			expect(outer.top - row.top).toBeCloseTo(4, 0);
			expect(inner.top - outer.top).toBeCloseTo(4, 0);
			expect([box.left, box.right]).toEqual([outer.left, outer.right]);
			expect(inner.left).toBeGreaterThanOrEqual(outer.left);
			expect(inner.right).toBeLessThanOrEqual(outer.right);
			expect(radius(band) - 4).toBeCloseTo(radius(label), 1);
		}
		let [wide, column] = [labels[1]!, bands[1]!].map((element) => element.getBoundingClientRect());
		expect(wide!.left - column!.left).toBeCloseTo(4, 0);
	});

	test("keeps a time clear of both edges of a half-hour column", () => {
		let grid = mount("52rem");
		let band = grid.querySelector('[data-slot="free-busy-band"]')!.getBoundingClientRect();
		let text = document.createRange();
		text.selectNodeContents(grid.querySelector('[data-slot="free-busy-slot"]')!);
		let time = text.getBoundingClientRect();
		expect(band.width).toBeLessThan(32);
		expect(time.left - band.left).toBeGreaterThanOrEqual(2);
		expect(band.right - time.right).toBeGreaterThanOrEqual(2);
	});

	test("leaves out the hours the selected band's outline would strike through", () => {
		let grid = mount();
		let hours = [...grid.querySelectorAll<HTMLElement>("[data-minute]")];
		let hidden = hours.filter((hour) => getComputedStyle(hour).visibility === "hidden");
		let selected = SLOTS.find((slot) => slot.selected)!;
		expect(hidden.map((hour) => Number(hour.dataset.minute))).toEqual(
			hours
				.map((hour) => Number(hour.dataset.minute))
				.filter((minute) => minute === selected.start || minute === selected.end),
		);
		expect(hidden.length).toBeGreaterThan(0);
	});

	test("marks the selected slot on its band and its link", () => {
		let grid = mount();
		let selected = grid.querySelectorAll("[data-selected]");
		expect(selected).toHaveLength(2);
		let link = grid.querySelector<HTMLAnchorElement>('a[aria-current="true"]')!;
		expect(link.getAttribute("href")).toBe("#three");
		expect(link.textContent).toBe("15:00");
		let band = grid.querySelector<HTMLElement>('[data-slot="free-busy-band"][data-selected]')!;
		expect(getComputedStyle(band).boxShadow).toContain("rgb(0, 90, 200)");
		expect(grid.querySelectorAll('a[data-slot="free-busy-slot"]')).toHaveLength(2);
	});

	test("keeps the names in view after the tracks scroll sideways", async () => {
		await page.viewport(375, 812);
		mounted = render(
			<FreeBusy
				label="Availability"
				start={480}
				end={1140}
				hours={HOURS}
				items={PEOPLE}
				slots={SLOTS}
				labels={LABELS}
			>
				{drawPerson}
			</FreeBusy>,
		);
		let grid = mounted.container.querySelector<HTMLElement>('[data-slot="free-busy"]')!;
		expect(grid.scrollWidth).toBeGreaterThan(grid.clientWidth);
		grid.scrollLeft = 200;
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(grid.scrollLeft).toBe(200);
		let name = grid
			.querySelector<HTMLElement>('[data-slot="free-busy-person"]')!
			.getBoundingClientRect();
		expect(name.left).toBeCloseTo(grid.getBoundingClientRect().left, 0);
		let hit = document.elementFromPoint(name.left + 10, name.top + name.height / 2);
		expect(hit?.closest('[data-slot="free-busy-person"]')).not.toBeNull();
	});

	test("summarizes each row's busy times for assistive tech", () => {
		let grid = mount();
		let summaries = [...grid.querySelectorAll<HTMLElement>('[data-slot="free-busy-summary"]')].map(
			(summary) => summary.textContent,
		);
		expect(summaries).toEqual([
			"Busy 9:00–10:00, 13:00–14:30",
			"Busy Lunch 11:00–12:00",
			"Free all day",
		]);
		expect(grid.querySelector('[data-slot="free-busy-track"]')?.getAttribute("aria-hidden")).toBe(
			"true",
		);
	});

	test("draws every item through the render function, in order, with its index", () => {
		mounted = render(
			<FreeBusy
				label="Availability"
				start={480}
				end={1140}
				hours={HOURS}
				items={PEOPLE}
				labels={LABELS}
			>
				{(person, index) => (
					<FreeBusy.Person key={person.id} data-index={index} busy={person.busy}>
						<FreeBusy.Avatar>{person.name.slice(0, 1)}</FreeBusy.Avatar>
						<FreeBusy.Name>{person.name}</FreeBusy.Name>
					</FreeBusy.Person>
				)}
			</FreeBusy>,
		);
		let rows = [
			...mounted.container.querySelectorAll<HTMLElement>('[data-slot="free-busy-person"]'),
		];
		expect(
			rows.map((row) => row.querySelector('[data-slot="free-busy-name"]')?.textContent),
		).toEqual(["Ana", "Bo", "Cy"]);
		expect(rows.map((row) => row.dataset.index)).toEqual(["0", "1", "2"]);
		expect(rows[0]!.firstElementChild?.getAttribute("data-slot")).toBe("free-busy-avatar");
		let tops = rows.map((row) => row.getBoundingClientRect().top);
		expect(tops[1]!).toBeGreaterThan(tops[0]!);
		expect(tops[2]!).toBeGreaterThan(tops[1]!);
	});

	test("draws no rows for an empty list", () => {
		mounted = render(
			<FreeBusy
				label="Availability"
				start={480}
				end={1140}
				hours={HOURS}
				items={[]}
				labels={LABELS}
			>
				{() => <FreeBusy.Person busy={[]} />}
			</FreeBusy>,
		);
		let grid = mounted.container.querySelector<HTMLElement>('[data-slot="free-busy"]')!;
		expect(grid.querySelectorAll('[data-slot="free-busy-person"]')).toHaveLength(0);
		expect(grid.querySelector('[data-slot="free-busy-axis"]')).not.toBeNull();
	});

	test("centers a busy block's title and trims a long one with an ellipsis", () => {
		let block = mount().querySelector<HTMLElement>('[data-slot="free-busy-block"][title]')!;
		let text = document.createRange();
		text.selectNodeContents(block);
		let outer = block.getBoundingClientRect();
		let inner = text.getBoundingClientRect();
		let style = getComputedStyle(block);
		let above = inner.top - outer.top;
		let below = outer.bottom - inner.bottom;
		expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
		expect(style.display).toBe("block");
		expect(style.textOverflow).toBe("ellipsis");
	});

	test("counts the step lines from the day's start in both directions", () => {
		let lines = mount().querySelector<HTMLElement>('[data-slot="free-busy-lines"]')!;
		lines.style.setProperty("--ui-neutral-border", "gray");
		expect(getComputedStyle(lines).backgroundImage).toContain("(to right,");
		rightToLeft();
		expect(getComputedStyle(lines).backgroundImage).toContain("(to left,");
	});

	test("keeps a phone's page as wide as the screen", async () => {
		await page.viewport(375, 812);
		mounted = render(
			<FreeBusy
				label="Availability"
				start={480}
				end={1140}
				hours={HOURS}
				items={PEOPLE}
				slots={SLOTS}
				labels={LABELS}
			>
				{drawPerson}
			</FreeBusy>,
		);
		expect(document.documentElement.scrollWidth).toBe(375);
	});

	test("thins crowded hour labels, keeping the first and the last apart from the rest", () => {
		let host = mount();
		let axis = host.querySelector<HTMLElement>('[data-slot="free-busy-axis"]')!;
		let shown = () =>
			[...axis.querySelectorAll<HTMLElement>("[data-minute]")]
				.filter((label) => !label.hasAttribute("data-crossed"))
				.filter((label) => getComputedStyle(label).visibility === "visible")
				.map((label) => label.textContent);
		axis.style.inlineSize = "60rem";
		expect(shown()).toContain("9:00");
		axis.style.inlineSize = "20rem";
		expect(shown()).toContain("8:00");
		expect(shown()).toContain("19:00");
		expect(shown()).not.toContain("9:00");
		expect(shown()).not.toContain("18:00");
	});
});
