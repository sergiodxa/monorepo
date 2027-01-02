/**
 * Holds the demo apps' screens to the window they are read in: on a phone every line and control
 * ends inside the page's margins, names and ids keep to one line, and rows of tiles start where
 * the headings do; on a laptop a topbar's labels stay on one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DemoApp } from "~/resources/views/demo-apps";

import { demoAppPages } from "~/app/test/demo-stories";
import { LAPTOP, openDemo, PHONE } from "~/app/test/demo-window";
import cairn from "~/resources/views/demo-apps/cairn";
import chorus from "~/resources/views/demo-apps/chorus";
import hangwell from "~/resources/views/demo-apps/hangwell";
import inkwell from "~/resources/views/demo-apps/inkwell";
import murmur from "~/resources/views/demo-apps/murmur";
import parley from "~/resources/views/demo-apps/parley";
import pulse from "~/resources/views/demo-apps/pulse";
import relay from "~/resources/views/demo-apps/relay";
import sundial from "~/resources/views/demo-apps/sundial";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/** Opens one screen of an app at a width. */
async function open(app: DemoApp, slug: string, path: string, width = PHONE): Promise<Document> {
	return openDemo(await demoAppPages(app, slug, [path]), path, width);
}

/** How light a color is from 0 to 1, read from the pixel the browser paints it as, opaque. */
function lightness(color: string): number {
	let brush = new OffscreenCanvas(1, 1).getContext("2d")!;
	brush.fillStyle = color;
	brush.fillRect(0, 0, 1, 1);
	let [red = 0, green = 0, blue = 0] = brush.getImageData(0, 0, 1, 1).data;
	return (red + green + blue) / (3 * 255);
}

describe("demo apps on a phone", () => {
	test("a Parley thread ends inside the page", async () => {
		let screen = await open(parley, "parley", "c/launch-v3?thread=l3");
		let thread = screen.querySelector<HTMLElement>('section[aria-label="Thread"]')!;

		for (let part of thread.children) {
			expect(part.scrollWidth).toBeLessThanOrEqual(PHONE);
			expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(PHONE);
		}
	});

	test("a Cairn sub-issue keeps its id on one line", async () => {
		let screen = await open(cairn, "cairn", "issue/WEB-118");
		let list = screen.querySelector('[aria-labelledby="cairn-sub-issues"]')!;
		let heights = [...list.querySelectorAll("a > span")]
			.filter((span) => /^WEB-\d+$/.test(span.textContent ?? ""))
			.map((span) => span.getBoundingClientRect().height);

		expect(heights).toHaveLength(3);
		expect(Math.max(...heights)).toBeLessThan(24);
	});

	test("an Inkwell post's status shows whole beside its menu", async () => {
		let screen = await open(inkwell, "inkwell", "posts");
		let table = screen.querySelector<HTMLElement>("#posts-table table")!;

		expect(table.scrollWidth).toBeLessThanOrEqual(table.parentElement!.clientWidth);
	});

	test("a Murmur shelf's title starts where the screen's heading does", async () => {
		let screen = await open(murmur, "murmur", "");
		let title = screen.querySelector<HTMLElement>("[data-video-shelf-part=title]")!;
		let start =
			title.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(title).paddingLeft);

		expect(start).toBeCloseTo(screen.querySelector("main h1, h1")!.getBoundingClientRect().left, 0);
	});

	test("Hangwell's trail leaves room before the poster it ends on", async () => {
		let screen = await open(hangwell, "hangwell", "p/quiet-grid");
		let trail = screen.querySelector('nav[aria-label="Breadcrumb"]')!;
		let current = trail.querySelector<HTMLElement>('[aria-current="page"]')!;

		expect(Number.parseFloat(getComputedStyle(current).paddingLeft)).toBeGreaterThan(4);
		expect(getComputedStyle(current).fontSize).toBe(
			getComputedStyle(trail.querySelector("a")!).fontSize,
		);
	});

	test("a Relay contact's conversation keeps its age on one line", async () => {
		let screen = await open(relay, "relay", "contacts/maya-chen");
		let ages = [...screen.querySelectorAll("time")].filter((time) =>
			/^\d+[mhd] ago$/.test(time.textContent ?? ""),
		);

		expect(ages.length).toBeGreaterThan(0);
		for (let age of ages) expect(age.getClientRects()).toHaveLength(1);
	});
});

describe("demo apps on a laptop", () => {
	test("Hangwell's card labels stand on a dark ground in a dark gallery", async () => {
		let screen = await open(hangwell, "hangwell", "shop", LAPTOP);
		screen.documentElement.className = "dark";
		let label = [...screen.querySelectorAll<HTMLElement>("main span")].find(
			(span) => span.children.length === 0 && span.textContent === "New",
		)!;
		let heart = screen.querySelector<HTMLElement>('main button[aria-label*="Ninefold Sun"]')!;

		for (let part of [label, heart]) {
			let { backgroundColor, color } = getComputedStyle(part);
			expect(lightness(color) - lightness(backgroundColor)).toBeGreaterThan(0.5);
		}
	});

	test("Hangwell's way out of an empty search is a button, not a bar", async () => {
		let screen = await open(hangwell, "hangwell", "search?q=zzz", LAPTOP);
		let out = [...screen.querySelectorAll("main a")].find(
			(link) => link.textContent === "Browse all posters",
		)!;

		expect(out.getBoundingClientRect().width).toBeLessThan(240);
	});

	test("Sundial's topbar keeps each view and button on one line however crowded it is", async () => {
		let screen = await open(sundial, "sundial", "", LAPTOP);
		let labels = [
			...screen.querySelectorAll<HTMLElement>("[data-shortcut=x], [data-shortcut=c]"),
		].filter((label) => label.getClientRects().length > 0);

		expect(labels).toHaveLength(2);
		for (let label of labels) {
			label.style.width = "1rem";
			expect(label.scrollHeight).toBeLessThan(40);
		}
	});
});

describe("demo apps' copy", () => {
	test("Chorus ranks a trend on the line that names its topic", async () => {
		let screen = await open(chorus, "chorus", "explore");

		expect(screen.body.textContent).toMatch(/1 · [A-Z][^·]* · Trending/);
	});

	test("Parley's messages show emoji, never their shortcodes", async () => {
		let screen = await open(parley, "parley", "c/general");

		expect(screen.querySelector("main")!.textContent).not.toMatch(/:[a-z_]+:/);
	});

	test("Pulse counts the incidents its overview lists", async () => {
		let screen = await open(pulse, "pulse", "");

		expect(screen.body.textContent).toContain("Three incidents are open right now.");
	});
});
