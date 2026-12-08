/**
 * Renders `SegmentedMeter` in a real browser: it announces one ARIA meter, fills segments
 * from the start in proportion to the value or its square root, keeps any value above the
 * minimum visible, and reads its colours from its custom properties.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { SegmentedMeter } from "./segmented-meter.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts a meter 200px wide and returns its root. */
function mount(props: SegmentedMeter.Props): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "200px";
	host.style.setProperty("--ui-brand-bg-solid", "rgb(30, 90, 200)");
	host.style.setProperty("--ui-neutral-border", "rgb(230, 230, 230)");
	document.body.appendChild(host);
	render(<SegmentedMeter {...props} />, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=segmented-meter]")!;
}

/** Each segment's filled flag, start to end. */
function filled(root: HTMLElement): boolean[] {
	return [...root.querySelectorAll<HTMLElement>("[data-slot=segmented-meter-segment]")].map(
		(segment) => segment.hasAttribute("data-filled"),
	);
}

describe("SegmentedMeter", () => {
	test("exposes one meter with its range and hides the segments", () => {
		let root = mount({ value: 40, "aria-label": "Storage" });
		expect(root.getAttribute("role")).toBe("meter");
		expect(root.getAttribute("aria-valuenow")).toBe("40");
		expect(root.getAttribute("aria-valuemin")).toBe("0");
		expect(root.getAttribute("aria-valuemax")).toBe("100");
		for (let segment of root.children) expect(segment.getAttribute("aria-hidden")).toBe("true");
	});

	test("fills segments in proportion to the value on a linear scale", () => {
		let root = mount({ value: 40, segments: 10, "aria-label": "Storage" });
		expect(filled(root)).toEqual([...Array(4).fill(true), ...Array(6).fill(false)]);
	});

	test("lifts a small value off the floor on a square-root scale", () => {
		let linear = filled(mount({ value: 9, max: 400, segments: 20, "aria-label": "Hours" }));
		document.body.replaceChildren();
		let sqrt = filled(
			mount({ value: 9, max: 400, segments: 20, scale: "sqrt", "aria-label": "Hours" }),
		);
		expect(linear.filter(Boolean)).toHaveLength(1);
		expect(sqrt.filter(Boolean)).toHaveLength(3);
	});

	test("fills nothing at the minimum, everything over the maximum, and clamps the value", () => {
		expect(filled(mount({ value: 0, "aria-label": "Empty" })).some(Boolean)).toBe(false);
		document.body.replaceChildren();
		let full = mount({ value: 140, "aria-label": "Full" });
		expect(filled(full).every(Boolean)).toBe(true);
		expect(full.getAttribute("aria-valuenow")).toBe("100");
	});

	test("lays the segments out as equal cells across its width", () => {
		let root = mount({ value: 50, segments: 5, "aria-label": "Half" });
		let widths = [...root.children].map((segment) =>
			Math.round(segment.getBoundingClientRect().width),
		);
		expect(new Set(widths).size).toBe(1);
		expect(root.getBoundingClientRect().width).toBe(200);
	});

	test("paints filled and empty segments from its colour and custom properties", () => {
		let root = mount({ value: 50, segments: 2, "aria-label": "Half" });
		let [on, off] = [...root.children];
		expect(getComputedStyle(on!).backgroundColor).toBe("rgb(30, 90, 200)");
		expect(getComputedStyle(off!).backgroundColor).toBe("rgb(230, 230, 230)");

		document.body.replaceChildren();
		let restyled = mount({
			value: 50,
			segments: 2,
			"aria-label": "Half",
			style: { "--ui-segmented-meter-fill": "rgb(200, 40, 30)" },
		});
		expect(getComputedStyle(restyled.children[0]!).backgroundColor).toBe("rgb(200, 40, 30)");
	});
});
