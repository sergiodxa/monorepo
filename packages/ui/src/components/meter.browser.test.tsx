/**
 * Renders `Meter` in a real browser and reads the pixels it paints, since the fill lives in
 * the engine's own pseudo-elements, whose computed styles a page cannot read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { Meter } from "./meter.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

const TRACK = "rgb(230, 230, 230)";
const DANGER = "rgb(200, 30, 40)";
const SUCCESS = "rgb(20, 120, 60)";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts a meter 200px wide and reads its color a quarter and three quarters along, at `height`. */
async function paint(
	props: Meter.IndicatorProps,
	height = 0.5,
): Promise<[start: string, end: string]> {
	let host = document.createElement("div");
	host.style.width = "200px";
	host.style.setProperty("--ui-neutral-border", TRACK);
	host.style.setProperty("--ui-danger-bg-solid", DANGER);
	host.style.setProperty("--ui-success-bg-solid", SUCCESS);
	document.body.appendChild(host);
	render(<Meter.Indicator aria-label="Strength" {...props} />, { container: host });
	await Promise.all(document.getAnimations().map((animation) => animation.finished));

	let shot: unknown = await page.screenshot({ element: host, base64: true, save: false });
	let base64 = typeof shot === "string" ? shot : (shot as { base64: string }).base64;
	let image = new Image();
	image.src = `data:image/png;base64,${base64}`;
	await image.decode();

	let canvas = document.createElement("canvas");
	canvas.width = image.width;
	canvas.height = image.height;
	let context = canvas.getContext("2d")!;
	context.drawImage(image, 0, 0);

	let at = (share: number) => {
		let [red, green, blue] = context.getImageData(
			image.width * share,
			image.height * height,
			1,
			1,
		).data;
		return `rgb(${red}, ${green}, ${blue})`;
	};
	return [at(0.25), at(0.75)];
}

describe("Meter.Indicator", () => {
	test("paints the fill in its color and the rest in the track's", async () => {
		expect(await paint({ value: 50, color: "danger" })).toEqual([DANGER, TRACK]);
	});

	test("fills the track from its top edge to its bottom one", async () => {
		expect(await paint({ value: 50, color: "danger" }, 0.15)).toEqual([DANGER, TRACK]);
		document.body.replaceChildren();
		expect(await paint({ value: 50, color: "danger" }, 0.85)).toEqual([DANGER, TRACK]);
	});

	test("keeps its color when the value scores outside the optimum range", async () => {
		let props = { value: 90, low: 30, high: 60, optimum: 10, color: "success" } as const;

		expect(await paint(props)).toEqual([SUCCESS, SUCCESS]);
	});
});
