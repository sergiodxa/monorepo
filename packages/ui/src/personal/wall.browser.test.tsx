/**
 * Renders `Wall`, `Pinned` and `Tape` in a real browser: pieces span the whole row on a phone
 * and their own columns as the wall widens, lean by half their tilt until there is room, drop
 * below their row only on a wide wall, and the tape sits over the piece without catching clicks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { rightToLeft } from "../test/direction.js";

import { Pinned, Tape, Wall } from "./wall.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: JSX.Element, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

/** A wall of three pieces: a wide dropped one, a tilted one, and one with a tall span. */
function threePieces(dense = false) {
	return (
		<Wall dense={dense} aria-label="On the wall">
			<Wall.Piece span={{ wide: 8, mid: 3 }} drop="2rem">
				<p>Wide</p>
			</Wall.Piece>
			<Wall.Piece span={2} tilt={4}>
				<Tape at="top" />
				<a href="/one">Tilted</a>
			</Wall.Piece>
			<Wall.Piece rows={2}>
				<p>Tall</p>
			</Wall.Piece>
		</Wall>
	);
}

/** The rotation a computed `rotate` reports, in degrees. */
function degrees(element: Element): number {
	let value = getComputedStyle(element).rotate;
	return value === "none" ? 0 : Number.parseFloat(value);
}

describe("Wall", () => {
	test("renders a named list of pieces", () => {
		let wall = mount(threePieces(), 1200).querySelector("ul")!;
		expect(wall.getAttribute("aria-label")).toBe("On the wall");
		expect(wall.querySelectorAll(":scope > li[data-slot=wall-piece]")).toHaveLength(3);
		expect(getComputedStyle(wall).listStyleType).toBe("none");
	});

	test("gives every piece the whole row on a phone, at half its tilt", () => {
		let host = mount(threePieces(), 360);
		let [wide, tilted] = [...host.querySelectorAll("li")];
		expect(wide!.getBoundingClientRect().width).toBeCloseTo(360, 0);
		expect(wide!.getBoundingClientRect().top).toBeLessThan(tilted!.getBoundingClientRect().top);
		expect(degrees(tilted!)).toBeCloseTo(2, 1);
		expect(getComputedStyle(wide!).marginBlockStart).toBe("0px");
	});

	test("alternates sides when the narrow width is under the whole row", () => {
		let host = mount(threePieces(), 360);
		host.querySelector("ul")!.style.setProperty("--ui-wall-narrow-width", "80%");
		let [first, second] = [...host.querySelectorAll("li")];
		expect(first!.getBoundingClientRect().left).toBeCloseTo(host.getBoundingClientRect().left, 0);
		expect(second!.getBoundingClientRect().right).toBeCloseTo(
			host.getBoundingClientRect().right,
			0,
		);
	});

	test("sets pieces side by side by their mid span and full tilt from 36rem", () => {
		let host = mount(threePieces(), 720);
		let [wide, tilted] = [...host.querySelectorAll("li")];
		expect(wide!.offsetTop).toBe(tilted!.offsetTop);
		expect(wide!.offsetWidth).toBeGreaterThan(tilted!.offsetWidth);
		expect(degrees(tilted!)).toBeCloseTo(4, 1);
		expect(getComputedStyle(wide!).marginBlockStart).toBe("0px");
	});

	test("takes the wide span and drop from 60rem", () => {
		let host = mount(threePieces(), 1200);
		let wall = host.querySelector("ul")!;
		let [wide, tilted] = [...host.querySelectorAll("li")];
		expect(getComputedStyle(wide!).marginBlockStart).toBe("32px");
		let ratio = wide!.getBoundingClientRect().width / wall.getBoundingClientRect().width;
		expect(ratio).toBeGreaterThan(0.6);
		expect(ratio).toBeLessThan(0.7);
		expect(getComputedStyle(tilted!).gridColumnStart).toBe("span 2");
	});

	test("packs later pieces into gaps when dense", () => {
		let wall = mount(threePieces(true), 1200).querySelector("ul")!;
		expect(getComputedStyle(wall).gridAutoFlow).toBe("dense");
	});

	test("runs a piece down its rows from 36rem", () => {
		let tall = mount(threePieces(), 720).querySelectorAll("li")[2]!;
		expect(getComputedStyle(tall).gridRowStart).toBe("span 2");
	});
});

describe("Pinned and Tape", () => {
	test("leans a pinned piece by its tilt and keeps it positioned for tape", () => {
		let pinned = mount(
			<Pinned tilt={-3}>
				<Tape at="start" />
				Note
			</Pinned>,
			400,
		).querySelector<HTMLElement>("[data-slot=pinned]")!;
		expect(degrees(pinned)).toBeCloseTo(-3, 1);
		expect(getComputedStyle(pinned).position).toBe("relative");
	});

	test("lays tape over the piece, hidden and letting clicks through", () => {
		let tape = mount(
			<Pinned>
				<Tape at="end" />
				Note
			</Pinned>,
			400,
		).querySelector<HTMLElement>("[data-slot=tape]")!;
		let style = getComputedStyle(tape);
		expect(tape.getAttribute("aria-hidden")).toBe("true");
		expect(style.position).toBe("absolute");
		expect(style.pointerEvents).toBe("none");
		expect(degrees(tape)).toBeCloseTo(36, 0);
	});

	test("centres tape on the top edge in both directions", () => {
		let host = mount(
			<Pinned>
				<Tape at="top" />
				Note
			</Pinned>,
			400,
		);
		let tape = host.querySelector<HTMLElement>("[data-slot=tape]")!;
		let distance = () => {
			let strip = tape.getBoundingClientRect();
			let piece = tape.parentElement!.getBoundingClientRect();
			return Math.abs(strip.left + strip.width / 2 - (piece.left + piece.width / 2));
		};

		expect(distance()).toBeLessThanOrEqual(3);
		rightToLeft();
		expect(distance()).toBeLessThanOrEqual(3);
	});
});
