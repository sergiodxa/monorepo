/**
 * Renders `ProgressTrack` in a real browser: steps share the width equally, the current one is
 * announced and drawn thicker, every step before it fills, and each step is named for a
 * screen reader while its name stays out of view.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ProgressTrack } from "./progress-track.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

/** Distinct colours for each state, so a test tells them apart by value. */
const COLOURS = {
	"--ui-progress-track-read": "rgb(1, 2, 3)",
	"--ui-progress-track-ahead": "rgb(4, 5, 6)",
	"--ui-progress-track-current": "rgb(7, 8, 9)",
};

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 300px wide and returns the track's `<nav>`. */
function mount(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "300px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("nav")!;
}

/** Five chapters with the third current and the fifth unpublished. */
function track() {
	return (
		<ProgressTrack aria-label="Your place in the story" style={COLOURS}>
			<ProgressTrack.Caption>3 of 5 chapters</ProgressTrack.Caption>
			<ProgressTrack.Steps>
				{[1, 2, 3, 4].map((n) => (
					<ProgressTrack.Step href={`/c/${n}`} current={n === 3}>
						Chapter {n}
					</ProgressTrack.Step>
				))}
				<ProgressTrack.Step>Chapter 5</ProgressTrack.Step>
			</ProgressTrack.Steps>
		</ProgressTrack>
	);
}

/** The bar inside each step, in order. */
function bars(nav: HTMLElement): HTMLElement[] {
	return [...nav.querySelectorAll<HTMLElement>("[data-slot=progress-track-bar]")];
}

describe("ProgressTrack", () => {
	test("names the landmark and each step, keeping the names out of view", () => {
		let nav = mount(track());
		expect(nav.getAttribute("aria-label")).toBe("Your place in the story");
		let links = [...nav.querySelectorAll("a")];
		expect(links.map((link) => link.textContent)).toEqual([
			"Chapter 1",
			"Chapter 2",
			"Chapter 3",
			"Chapter 4",
		]);
		let name = links[0]!.querySelector("span:not([aria-hidden])")!;
		expect(name.getBoundingClientRect().width).toBeLessThanOrEqual(1);
	});

	test("shares the width equally and draws an unpublished step without a link", () => {
		let nav = mount(track());
		for (let bar of bars(nav)) expect(bar.getBoundingClientRect().width).toBeGreaterThan(50);
		let widths = [...nav.querySelectorAll("ol > li")].map((item) =>
			Math.round(item.getBoundingClientRect().width),
		);
		expect(new Set(widths).size).toBe(1);
		let last = nav.querySelector("ol > li:last-child [data-slot=progress-track-step]")!;
		expect(last.tagName).toBe("SPAN");
	});

	test("fills the steps behind the current one and thickens the current one", () => {
		let nav = mount(track());
		let current = nav.querySelector("[aria-current=step]")!;
		expect(current.textContent).toBe("Chapter 3");
		let [first, second, now, ahead] = bars(nav).map((bar) => getComputedStyle(bar));
		expect([first, second, now, ahead].map((style) => style!.backgroundColor)).toEqual([
			"rgb(1, 2, 3)",
			"rgb(1, 2, 3)",
			"rgb(7, 8, 9)",
			"rgb(4, 5, 6)",
		]);
		expect(now!.blockSize).toBe("4px");
		expect(ahead!.blockSize).toBe("2px");
	});

	test("paints a bar with the fill its step sets, as hovering does", () => {
		let nav = mount(track());
		nav.style.setProperty("--ui-progress-track-hover", "rgb(9, 9, 9)");
		let link = nav.querySelectorAll("a")[3]!;
		link.style.setProperty("--ui-progress-track-fill", "var(--ui-progress-track-hover)");
		expect(getComputedStyle(bars(nav)[3]!).backgroundColor).toBe("rgb(9, 9, 9)");
	});

	test("reads its colours from the root's custom properties", () => {
		let nav = mount(
			<ProgressTrack
				style={{
					"--ui-progress-track-read": "rgb(1, 2, 3)",
					"--ui-progress-track-ahead": "rgb(4, 5, 6)",
				}}
			>
				<ProgressTrack.Steps>
					<ProgressTrack.Step href="/1">One</ProgressTrack.Step>
					<ProgressTrack.Step href="/2" current>
						Two
					</ProgressTrack.Step>
					<ProgressTrack.Step href="/3">Three</ProgressTrack.Step>
				</ProgressTrack.Steps>
			</ProgressTrack>,
		);
		let [read, , ahead] = bars(nav).map((bar) => getComputedStyle(bar).backgroundColor);
		expect(read).toBe("rgb(1, 2, 3)");
		expect(ahead).toBe("rgb(4, 5, 6)");
	});
});
