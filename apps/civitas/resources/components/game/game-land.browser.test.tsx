/**
 * Buying land in the running game, with its worker, through real pointer events: the land tool
 * in hand, a click on a parcel opens its card, buying in instalments joins the land at once and
 * the Debt window lists the plan. This is the flow every new city needs to grow past its limits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Game } from "./game";
import { LANGUAGE_KEY } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let cleanup: (() => void) | undefined;

/**
 * How long a built Buenos Aires start may take to found in the browser worker. The same founding
 * finishes in tens of seconds in Bun, and the worker has taken more than a minute here.
 */
const FOUNDING_WAIT_MS = 240_000;

afterEach(() => cleanup?.());

/** Resolves once `find` returns an element, polling every frame for up to `ms`. */
async function until<T>(find: () => T | null | undefined, ms: number): Promise<T> {
	let started = performance.now();
	for (;;) {
		let found = find();
		if (found !== null && found !== undefined) return found;
		if (performance.now() - started > ms) throw new Error("timed out");
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/**
 * Clicks the map on a grid of points, nearest the centre first, until a parcel's card opens;
 * the parcels on offer ring the city, which the camera opens on.
 */
async function pickParcel(canvas: HTMLCanvasElement): Promise<HTMLElement> {
	let { width, height } = canvas.getBoundingClientRect();
	let points: { x: number; y: number }[] = [];
	for (let gy = 1; gy < 12; gy++) {
		for (let gx = 1; gx < 12; gx++) points.push({ x: (gx * width) / 12, y: (gy * height) / 12 });
	}
	points.sort(
		(a, b) =>
			Math.hypot(a.x - width / 2, a.y - height / 2) - Math.hypot(b.x - width / 2, b.y - height / 2),
	);
	for (let position of points) {
		await page.elementLocator(canvas).click({ position });
		let card = document.querySelector<HTMLElement>("[data-parcel-card]");
		if (card !== null) return card;
	}
	throw new Error("no parcel on offer under any point of the map");
}

test("picks a parcel with the land tool, buys it in instalments and lists it as debt", async () => {
	await page.viewport(1280, 900);
	localStorage.clear();
	localStorage.setItem(LANGUAGE_KEY, "en");
	let result = render(<Game title="Civitas" />);
	cleanup = () => result.cleanup();

	let canvas = await until(() => document.querySelector("canvas"), 10_000);
	let dialog = await until(
		() => document.querySelector<HTMLDialogElement>("dialog#new-city[open]"),
		30_000,
	);
	await userEvent.click(
		dialog.querySelector<HTMLInputElement>('input[name="start"][value="buenos-aires"]')!,
	);
	await userEvent.click(page.getByRole("button", { name: "Found the city", exact: true }));
	await until(
		() => (document.querySelector("dialog#new-city[open]") === null ? true : null),
		30_000,
	);
	await until(
		() => (document.body.textContent?.includes("Founding the city") ? null : true),
		FOUNDING_WAIT_MS,
	);
	await until(
		() => (document.body.textContent?.includes("Preparing the city") ? null : true),
		60_000,
	);
	await userEvent.click(page.getByRole("button", { name: "Land", exact: true }));
	await userEvent.click(document.querySelector<HTMLElement>('[data-tool="buy-land"]')!);

	let card = await pickParcel(canvas);
	expect(card.textContent).toContain("How to pay");
	await userEvent.click(card.querySelector<HTMLInputElement>('input[name="months"][value="60"]')!);
	await userEvent.click(page.getByRole("button", { name: "Buy", exact: true }));

	await until(() => (document.body.textContent?.includes("Bought land") ? true : null), 10_000);
	expect(document.querySelector("[data-parcel-card]")).toBeNull();
	await userEvent.click(document.querySelector<HTMLElement>('[data-window="debt"]')!);
	let plans = await until(() => document.querySelector("[data-land-plans]"), 5_000);
	expect(plans.textContent).toMatch(/^Land in instalments \(1 parcel\)\$\s?[\d,]+ a month/);
}, 360_000);
