/**
 * Holds the ring's thumb to the ring in a real browser: at the top for a hue of zero, half the
 * ring's height above its centre less half a thumb, however the wheel was given its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { bs, is } from "@sdxc/u/size";
import { afterEach, describe, expect, test } from "vitest";

import { ColorWheel } from "./color-wheel.js";
import { colorWheelDrag } from "./mixins/color-wheel-drag.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** How far above the ring's centre its thumb sits, in pixels, read from the drawn transform. */
function thumbOffset(node: JSX.Element): number {
	mounted = render(node);
	let wheel = mounted.container.querySelector("[data-slot=color-wheel]")!;
	return -new DOMMatrix(getComputedStyle(wheel, "::after").transform).f;
}

describe("ColorWheel", () => {
	test("keeps its thumb on the ring at the default size", () => {
		expect(thumbOffset(<ColorWheel aria-label="Hue" mix={[colorWheelDrag()]} />)).toBeCloseTo(
			86,
			1,
		);
	});

	test("keeps its thumb on a ring sized by its custom property", () => {
		let wheel = (
			<ColorWheel
				aria-label="Hue"
				style={{ "--ui-color-wheel-size": "5rem" }}
				mix={[colorWheelDrag()]}
			/>
		);
		expect(thumbOffset(wheel)).toBeCloseTo(30, 1);
	});

	test("keeps its thumb on a ring sized by its width and height", () => {
		let wheel = <ColorWheel aria-label="Hue" mix={[is("5rem"), bs("5rem"), colorWheelDrag()]} />;
		expect(thumbOffset(wheel)).toBeCloseTo(30, 1);
	});
});
