/**
 * Renders the timecode strip in a real browser: each mark stands at its share of the runtime
 * as a link carrying its time for a screen reader, the readings under the strip print the
 * start and the end, and the plain variant draws no sprocket holes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { rightToLeft } from "../test/direction.js";

import { TimecodeStrip } from "./timecode-strip.js";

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

afterEach(() => {
	document.body.replaceChildren();
});

describe("TimecodeStrip", () => {
	test("stands each mark at its share of the runtime, linked and timed", () => {
		let host = mount(
			600,
			<TimecodeStrip duration={6000} aria-label="Moments to catch">
				<TimecodeStrip.Mark at={1500} href="#moment-1">
					1
				</TimecodeStrip.Mark>
				<TimecodeStrip.Mark at={4500} href="#moment-2">
					2
				</TimecodeStrip.Mark>
			</TimecodeStrip>,
		);
		let track = host.querySelector("[data-slot=timecode-strip-track]")!.getBoundingClientRect();
		let ticks = [...host.querySelectorAll("[data-slot=timecode-strip-tick]")].map((tick) => {
			let box = tick.getBoundingClientRect();
			return (box.left + box.width / 2 - track.left) / track.width;
		});
		expect(ticks[0]).toBeCloseTo(0.25, 2);
		expect(ticks[1]).toBeCloseTo(0.75, 2);
		let mark = host.querySelector("a")!;
		expect(mark.getAttribute("href")).toBe("#moment-1");
		let time = mark.querySelector("time")!;
		expect(time.getAttribute("datetime")).toBe("PT25M0S");
		expect(time.textContent).toBe("25:00");
		expect(time.getBoundingClientRect().width).toBeLessThanOrEqual(1);
		expect(host.querySelector("[data-slot=timecode-strip-scale]")!.textContent).toBe("0:001:40:00");
		expect(host.querySelector("ol")!.children).toHaveLength(2);
		expect(getComputedStyle(host.querySelector("ol")!).backgroundImage).toContain(
			"radial-gradient",
		);
	});

	test("draws a plain track and pins a moment past the end to the end", () => {
		let host = mount(
			400,
			<TimecodeStrip duration={100} variant="plain">
				<TimecodeStrip.Mark at={250} href="#late">
					A
				</TimecodeStrip.Mark>
			</TimecodeStrip>,
		);
		let track = host.querySelector("ol")!;
		expect(getComputedStyle(track).backgroundImage).toBe("none");
		let box = track.getBoundingClientRect();
		let tick = host.querySelector("[data-slot=timecode-strip-tick]")!.getBoundingClientRect();
		expect(Math.abs(tick.left + tick.width / 2 - box.right)).toBeLessThan(1);
	});

	test("stands each mark at its share from the right in a right-to-left page", () => {
		rightToLeft();
		let host = mount(
			600,
			<TimecodeStrip duration={6000}>
				<TimecodeStrip.Mark at={1500} href="#moment-1">
					1
				</TimecodeStrip.Mark>
			</TimecodeStrip>,
		);
		let track = host.querySelector("ol")!.getBoundingClientRect();
		let tick = host.querySelector("[data-slot=timecode-strip-tick]")!.getBoundingClientRect();

		expect((track.right - (tick.left + tick.width / 2)) / track.width).toBeCloseTo(0.25, 2);
	});
});
