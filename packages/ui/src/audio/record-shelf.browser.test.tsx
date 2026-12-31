/**
 * Renders the record shelf and the sleeve stack in a real browser: spines stand at their
 * format's height in their own colours and rise under focus, the row scrolls on a phone, and
 * the disc slides further out of its sleeve when a link around it is hovered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { RecordShelf } from "./record-shelf.js";
import { SleeveStack } from "./sleeve-stack.js";

import "../reset.css";
import "../theme.css";

/** The records the shelf holds, one of each format. */
const RECORDS = [
	{
		slug: "saudade",
		title: "Saudade for Machines",
		artist: "Tram Bell",
		height: "lp",
		color: "rgb(244, 231, 200)",
	},
	{
		slug: "fog",
		title: "Harbour Fog",
		artist: "Night Ferry",
		height: "single",
		color: "rgb(30, 60, 90)",
	},
	{
		slug: "tape",
		title: "Kitchen Tape",
		artist: "Noor",
		height: "cassette",
		color: "rgb(200, 40, 40)",
	},
] as const;

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(width: number, node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** A shelf of the three records. */
function Shelf() {
	return () => (
		<RecordShelf items={RECORDS} aria-label="The record shelf">
			{(record) => (
				<RecordShelf.Spine
					href={`/records/${record.slug}`}
					height={record.height}
					color={record.color}
				>
					<RecordShelf.Title>{record.title}</RecordShelf.Title>
					<RecordShelf.Artist>{record.artist}</RecordShelf.Artist>
				</RecordShelf.Spine>
			)}
		</RecordShelf>
	);
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("RecordShelf", () => {
	test("stands each spine at its format's height, in its own colour, as a named link", () => {
		let host = mount(800, <Shelf />);
		let nav = host.querySelector("nav")!;
		expect(nav.getAttribute("aria-label")).toBe("The record shelf");
		let spines = [...host.querySelectorAll<HTMLAnchorElement>("a[data-slot=record-shelf-spine]")];
		expect(spines.map((spine) => spine.getAttribute("href"))).toEqual([
			"/records/saudade",
			"/records/fog",
			"/records/tape",
		]);
		let [lp, single, cassette] = spines.map((spine) => spine.getBoundingClientRect().height);
		expect(single! / lp!).toBeCloseTo(0.58, 1);
		expect(cassette! / lp!).toBeCloseTo(0.36, 1);
		expect(getComputedStyle(spines[1]!).backgroundColor).toBe("rgb(30, 60, 90)");
		let bottoms = spines.map((spine) => Math.round(spine.getBoundingClientRect().bottom));
		expect(new Set(bottoms).size).toBe(1);
		expect(spines[0]!.textContent).toContain("Saudade for Machines");
	});

	test("raises a spine out of the row on keyboard focus", async () => {
		let host = mount(800, <Shelf />);
		let spine = host.querySelector<HTMLAnchorElement>("a[data-slot=record-shelf-spine]")!;
		let before = spine.getBoundingClientRect().top;
		await userEvent.tab();
		expect(document.activeElement).toBe(spine);
		spine.style.transition = "none";
		expect(spine.getBoundingClientRect().top).toBeLessThan(before - 8);
	});

	test("rests the bookend against the last spine and covers none of it", () => {
		let host = mount(800, <Shelf />);
		let bookend = host.querySelector("[data-slot=record-shelf-bookend]")!;
		let last = [...host.querySelectorAll("a")].at(-1)!.getBoundingClientRect();
		let gap = bookend.getBoundingClientRect().left - last.right;
		expect(gap).toBeGreaterThanOrEqual(0);
		expect(gap).toBeLessThan(12);
	});

	test("scrolls the row sideways instead of the page in a narrow box", () => {
		let host = mount(120, <Shelf />);
		let row = host.querySelector<HTMLElement>("[data-slot=record-shelf-row]")!;
		expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
		expect(host.scrollWidth).toBeLessThanOrEqual(120);
	});
});

describe("SleeveStack", () => {
	test("shows the disc at the sleeve's open edge and slides it out under a holding link", async () => {
		let host = mount(
			300,
			<a href="/records/saudade">
				<SleeveStack>
					<SleeveStack.Disc>
						<span />
					</SleeveStack.Disc>
					<SleeveStack.Sleeve>
						<span />
					</SleeveStack.Sleeve>
				</SleeveStack>
			</a>,
		);
		let disc = host.querySelector<HTMLElement>("[data-slot=sleeve-stack-disc]")!;
		let sleeve = host.querySelector<HTMLElement>("[data-slot=sleeve-stack-sleeve]")!;
		disc.style.transition = "none";
		let sleeveBox = sleeve.getBoundingClientRect();
		expect(Math.round(sleeveBox.width)).toBe(Math.round(sleeveBox.height));
		let rest = disc.getBoundingClientRect().right;
		expect(rest).toBeGreaterThan(sleeveBox.right);
		expect(document.elementFromPoint(sleeveBox.left + 10, sleeveBox.top + 10)).toBe(
			sleeve.firstElementChild,
		);
		await userEvent.hover(host.querySelector("a")!);
		expect(disc.getBoundingClientRect().right).toBeGreaterThan(rest + 10);
	});
});
