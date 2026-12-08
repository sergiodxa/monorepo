/**
 * Renders `ContactSheet` and `FilmStrip` in a real browser: frames sit in reading order on
 * dark paper, prints crop to the sheet's ratio, the pick is ringed and named, and the strip
 * shares its width between its frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ContactSheet, FilmStrip } from "./contact-sheet.js";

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

/** Six frames, the third ringed as the pick. */
function sheet() {
	return (
		<ContactSheet aria-label="Roll 12">
			{[1, 2, 3, 4, 5, 6].map((frame) => (
				<ContactSheet.Frame pick={frame === 3 ? "My pick" : undefined}>
					<ContactSheet.Print>
						<svg viewBox="0 0 30 40" role="img" aria-label={`Frame ${frame}`} />
					</ContactSheet.Print>
					<ContactSheet.Number>
						{frame} · {frame}A
					</ContactSheet.Number>
				</ContactSheet.Frame>
			))}
		</ContactSheet>
	);
}

describe("ContactSheet", () => {
	test("lists the frames in order on paper darker than its text", () => {
		let list = mount(sheet(), 600).querySelector("ol")!;
		expect(list.getAttribute("aria-label")).toBe("Roll 12");
		expect(
			[...list.querySelectorAll("[data-slot=contact-sheet-number]")].map((n) => n.textContent),
		).toEqual(["1 · 1A", "2 · 2A", "3 · 3A", "4 · 4A", "5 · 5A", "6 · 6A"]);
		let style = getComputedStyle(list);
		expect(style.backgroundColor).not.toBe(style.color);
	});

	test("crops every print to three by four by default", () => {
		let print = mount(sheet(), 600).querySelector<HTMLElement>("[data-slot=contact-sheet-print]")!;
		let box = print.getBoundingClientRect();
		expect(box.width / box.height).toBeCloseTo(0.75, 2);
		expect(getComputedStyle(print).overflow).toBe("hidden");
	});

	test("fits as many frames across as the minimum allows", () => {
		let host = mount(sheet(), 600);
		let frames = [...host.querySelectorAll<HTMLElement>("[data-slot=contact-sheet-frame]")];
		let firstRow = frames.filter((frame) => frame.offsetTop === frames[0]!.offsetTop);
		expect(firstRow.length).toBeGreaterThan(3);
	});

	test("rings only the pick, naming the ring for assistive technology", () => {
		let host = mount(sheet(), 600);
		let rings = host.querySelectorAll("[data-slot=contact-sheet-pick]");
		expect(rings).toHaveLength(1);
		expect(rings[0]!.getAttribute("role")).toBe("img");
		expect(rings[0]!.getAttribute("aria-label")).toBe("My pick");
		expect(rings[0]!.closest("li")?.hasAttribute("data-pick")).toBe(true);
		expect(getComputedStyle(rings[0]!).pointerEvents).toBe("none");
	});
});

describe("FilmStrip", () => {
	test("shares the strip's width between its frames in one row", () => {
		let strip = mount(
			<FilmStrip aria-hidden="true">
				{[1, 2, 3, 4].map(() => (
					<FilmStrip.Frame>
						<svg viewBox="0 0 30 40" />
					</FilmStrip.Frame>
				))}
			</FilmStrip>,
			400,
		).querySelector("ol")!;
		let frames = [...strip.querySelectorAll<HTMLElement>("li")];
		expect(new Set(frames.map((frame) => frame.offsetTop)).size).toBe(1);
		expect(frames[0]!.offsetWidth).toBe(frames[3]!.offsetWidth);
		expect(strip.getAttribute("aria-hidden")).toBe("true");
		expect(getComputedStyle(strip).backgroundImage).toContain("radial-gradient");
	});
});
