/**
 * Holds the order tracker to its contract in a real browser: steps before the current one
 * are done and later ones to come, a step finds its place by id, and the live island moves
 * the steps, headline, estimate and map marker as each streamed line lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";
import type { Handle } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { render } from "remix/component/test";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import { OrderLive, OrderSteps, parseOrderLine } from "./order-tracker.js";

import "../theme.css";

/** Answers the order's stream in each test. */
const WORKER = setupWorker();

let mounted: RenderResult | undefined;

beforeAll(async () => {
	await WORKER.start({ quiet: true, onUnhandledRequest: "bypass" });
});

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	WORKER.resetHandlers();
});

afterAll(() => {
	WORKER.stop();
});

/** A delivery's step ids, in order. */
const STEPS = ["placed", "preparing", "on-the-way", "delivered"];

/** A delivery's timeline at `current`. */
function Steps(handle: Handle<{ current: string }>) {
	return () => (
		<OrderSteps steps={STEPS} current={handle.props.current}>
			<OrderSteps.Step step="placed">Order placed</OrderSteps.Step>
			<OrderSteps.Step step="preparing">Being prepared</OrderSteps.Step>
			<OrderSteps.Step step="on-the-way">On the way</OrderSteps.Step>
			<OrderSteps.Step step="delivered">Delivered</OrderSteps.Step>
		</OrderSteps>
	);
}

/** Waits until a check passes, for an island reading a stream. */
async function until(check: () => boolean, timeout = 3000): Promise<void> {
	let start = performance.now();
	while (!check()) {
		if (performance.now() - start > timeout) throw new Error("timed out");
		await new Promise((resolve) => setTimeout(resolve, 20));
	}
}

/** Each step row's state, in order. */
function states(root: HTMLElement): string[] {
	return [...root.querySelectorAll<HTMLElement>("[data-order-step]")].map(
		(row) => row.dataset.state ?? "",
	);
}

describe("OrderSteps", () => {
	test("marks earlier steps done, the reached one current and later ones to come", () => {
		mounted = render(<Steps current="preparing" />);
		expect(states(mounted.container)).toEqual(["done", "current", "todo", "todo"]);
		expect(mounted.container.querySelector('[aria-current="step"]')?.textContent).toBe(
			"Being prepared",
		);
	});

	test("sets a step's detail under its label, and keeps a step without one to its label", () => {
		mounted = render(
			<OrderSteps current="on-the-way" steps={["placed", "on-the-way", "delivered"]}>
				<OrderSteps.Step step="placed">
					Order placed<OrderSteps.Detail>Mon 16 Nov</OrderSteps.Detail>
				</OrderSteps.Step>
				<OrderSteps.Step step="on-the-way">
					On the way<OrderSteps.Detail>Scanned in Leeds</OrderSteps.Detail>
				</OrderSteps.Step>
				<OrderSteps.Step step="delivered">Delivered</OrderSteps.Step>
			</OrderSteps>,
		);
		let rows = [...mounted.container.querySelectorAll<HTMLElement>("[data-order-step]")];
		expect(rows.map((row) => row.textContent)).toEqual([
			"Order placedMon 16 Nov",
			"On the wayScanned in Leeds",
			"Delivered",
		]);
		let detail = rows[1]!.querySelector<HTMLElement>('[data-slot="order-step-detail"]')!;
		let text = detail.parentElement!;
		expect(detail.getBoundingClientRect().top).toBeGreaterThan(
			text.getBoundingClientRect().top + 8,
		);
		expect(getComputedStyle(detail).fontWeight).toBe("400");
		expect(rows[2]!.querySelector('[data-slot="order-step-detail"]')).toBeNull();
	});

	test("reads a stream line, and refuses one for a step it lacks", () => {
		expect(parseOrderLine("on-the-way 0.420 9", STEPS)).toEqual({
			step: "on-the-way",
			progress: 0.42,
			minutes: 9,
		});
		expect(parseOrderLine("lost 1 2", STEPS)).toBeUndefined();
	});

	test("draws a step alone, or one the timeline does not list, as still to come", () => {
		mounted = render(
			<div>
				<OrderSteps.Step step="placed">Alone</OrderSteps.Step>
				<OrderSteps steps={STEPS} current="placed">
					<OrderSteps.Step step="lost">Lost</OrderSteps.Step>
				</OrderSteps>
			</div>,
		);
		expect(states(mounted.container)).toEqual(["todo", "todo"]);
	});
});

describe("OrderLive", () => {
	test("moves the steps, headline, estimate and marker as lines land", async () => {
		let send: (text: string) => void = () => {};
		let finish: () => void = () => {};
		let opened = false;
		WORKER.use(
			http.get("/orders/7/progress", () => {
				let body = new ReadableStream<Uint8Array>({
					start(controller) {
						let encoder = new TextEncoder();
						opened = true;
						send = (text) => controller.enqueue(encoder.encode(text));
						finish = () => controller.close();
					},
				});
				return new HttpResponse(body, { headers: { "content-type": "text/plain" } });
			}),
		);
		mounted = render(
			<div id="order-7">
				<h1 data-order-headline="">Sending your order</h1>
				<span data-order-eta-label="">Arriving in</span>
				<span data-order-eta="">25 min</span>
				<svg>
					<g data-map-marker="" />
				</svg>
				<Steps current="placed" />
				<OrderLive
					src="/orders/7/progress"
					root="order-7"
					steps={STEPS}
					headlines={{
						placed: "Sending",
						preparing: "Cooking",
						"on-the-way": "On its way",
						delivered: "Enjoy!",
					}}
					labels={{
						arriving: "Arriving in",
						arrived: "Delivered",
						done: "Arrived",
						minutes: "{n} min",
					}}
				/>
			</div>,
		);
		let root = mounted.container;
		await until(() => opened);
		send("on-the-way 0.500 7\n");
		await until(() => root.querySelector("[data-order-eta]")!.textContent === "7 min");
		expect(states(root)).toEqual(["done", "done", "current", "todo"]);
		expect(root.querySelector("[data-order-headline]")!.textContent).toBe("On its way");
		let marker = root.querySelector<SVGElement>("[data-map-marker]")!;
		expect(marker.style.getPropertyValue("--ui-map-progress")).toBe("0.5");
		send("delivered 1.000 0\n");
		finish();
		await until(() => root.querySelector("[data-order-eta]")!.textContent === "Arrived");
		expect(root.querySelector("[data-order-eta-label]")!.textContent).toBe("Delivered");
		expect(states(root)).toEqual(["done", "done", "done", "current"]);
	});
});
