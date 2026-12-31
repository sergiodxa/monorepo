/**
 * Presses the optimistic toggle in a real browser against a mocked server: it flips at
 * once, posts the form in the background, puts itself back and says "Failed" when the
 * server refuses, and renders a plain POST form for a browser without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { delay, http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import { OptimisticToggle } from "./optimistic-toggle.js";

import "../reset.css";

const WORKER = setupWorker();

/** Disposes every island the test mounted. */
let cleanups: Array<() => void> = [];

/** Every body the mocked server received, oldest first. */
let received: Array<Record<string, string>> = [];

/** Mounts a star toggle for one post and returns its form. */
async function mount(
	pressed = false,
	labels: OptimisticToggle.Labels = { label: "Star", failed: "Failed" },
): Promise<HTMLFormElement> {
	let mounted = render(
		<OptimisticToggle
			action="/posts/42/star"
			name="starred"
			pressed={pressed}
			fields={{ csrf: "t0ken", returnTo: "/inbox" }}
			labels={labels}
		>
			<OptimisticToggle.On>{labels.pressed ?? labels.label}</OptimisticToggle.On>
			<OptimisticToggle.Off>{labels.label}</OptimisticToggle.Off>
		</OptimisticToggle>,
	);
	cleanups.push(mounted.cleanup);
	await new Promise((resolve) => requestAnimationFrame(resolve));
	return mounted.container.querySelector("form")!;
}

/** The toggle's button. */
function button(form: HTMLFormElement): HTMLButtonElement {
	return form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
}

/** Answers the star endpoint with `status`, after `wait` milliseconds. */
function answer(status: number, wait = 0) {
	WORKER.use(
		http.post("/posts/42/star", async ({ request }) => {
			received.push(Object.fromEntries((await request.formData()) as Iterable<[string, string]>));
			await delay(wait);
			return new HttpResponse(null, { status });
		}),
	);
}

beforeAll(async () => {
	await WORKER.start({ quiet: true, onUnhandledRequest: "bypass" });
});

afterEach(() => {
	for (let cleanup of cleanups.splice(0)) cleanup();
	WORKER.resetHandlers();
	received = [];
	document.body.replaceChildren();
});

afterAll(() => {
	WORKER.stop();
});

describe("OptimisticToggle", () => {
	test("renders a plain POST form that submits the next state", async () => {
		let form = await mount(false);

		expect(form.method).toBe("post");
		expect(form.getAttribute("action")).toBe("/posts/42/star");
		let data = Object.fromEntries(new FormData(form));
		expect(data).toEqual({ csrf: "t0ken", returnTo: "/inbox", starred: "true" });
		expect(button(form).getAttribute("aria-pressed")).toBe("false");
		expect(button(form).innerText).toBe("Star");
	});

	test("is exactly as wide as its button while it has nothing to say", async () => {
		let form = await mount(false);

		expect(form.getBoundingClientRect().width).toBeCloseTo(
			button(form).getBoundingClientRect().width,
			1,
		);
		expect(form.querySelector('[role="status"]')).not.toBeNull();
	});

	test("flips before the server answers and posts in the background", async () => {
		answer(200, 300);
		let form = await mount(false);

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 30));

		expect(button(form).getAttribute("aria-pressed")).toBe("true");
		expect(form.hasAttribute("data-pressed")).toBe(true);

		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(received).toEqual([{ csrf: "t0ken", returnTo: "/inbox", starred: "true" }]);
		expect(button(form).getAttribute("aria-pressed")).toBe("true");
		expect(form.querySelector('[role="status"]')?.textContent).toBe("");
	});

	test("puts itself back and says Failed in place when the server refuses", async () => {
		answer(500);
		let form = await mount(true);
		let events: Array<{ pressed: boolean; failed: boolean }> = [];
		let settled: boolean[] = [];
		form.addEventListener("ui:optimistic-toggle", (event) => {
			events.push({ pressed: event.pressed, failed: event.failed });
			settled.push(event.settled);
		});

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(button(form).getAttribute("aria-pressed")).toBe("true");
		expect(button(form).dataset.color).toBe("danger");
		expect(form.querySelector('[role="status"]')?.textContent).toBe("Failed");
		expect(events).toEqual([
			{ pressed: false, failed: false },
			{ pressed: true, failed: true },
		]);
		expect(settled).toEqual([false, true]);
	});

	test("tells the page once the server confirms the change", async () => {
		answer(204, 100);
		let form = await mount(false);
		let events: Array<{ pressed: boolean; failed: boolean; settled: boolean }> = [];
		form.addEventListener("ui:optimistic-toggle", (event) =>
			events.push({ pressed: event.pressed, failed: event.failed, settled: event.settled }),
		);

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 30));
		expect(events).toEqual([{ pressed: true, failed: false, settled: false }]);

		await new Promise((resolve) => setTimeout(resolve, 200));
		expect(events).toEqual([
			{ pressed: true, failed: false, settled: false },
			{ pressed: true, failed: false, settled: true },
		]);
	});

	test("confirms only the newest press when presses overlap", async () => {
		answer(204, 150);
		let form = await mount(false);
		let settled: boolean[] = [];
		form.addEventListener("ui:optimistic-toggle", (event) => {
			if (event.settled) settled.push(event.pressed);
		});

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 30));
		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 400));

		expect(settled).toEqual([false]);
	});

	test("says the refusal copy listed for the response status", async () => {
		answer(507);
		let form = await mount(false, {
			label: "Save",
			failed: "Could not be saved",
			refused: { 507: "Your saved posts are full" },
		});
		let statuses: Array<number | null> = [];
		form.addEventListener("ui:optimistic-toggle", (event) => statuses.push(event.status));

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(form.querySelector('[role="status"]')?.textContent).toBe("Your saved posts are full");
		expect(button(form).getAttribute("aria-pressed")).toBe("false");
		expect(statuses).toEqual([null, 507]);
	});

	test("falls back to the failed copy for a status the refusals leave out", async () => {
		answer(409);
		let form = await mount(false, {
			label: "Save",
			failed: "Could not be saved",
			refused: { 507: "Your saved posts are full" },
		});
		let statuses: Array<number | null> = [];
		form.addEventListener("ui:optimistic-toggle", (event) => statuses.push(event.status));

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(form.querySelector('[role="status"]')?.textContent).toBe("Could not be saved");
		expect(statuses).toEqual([null, 409]);
	});

	test("reports a network error with no status", async () => {
		WORKER.use(http.post("/posts/42/star", () => HttpResponse.error()));
		let form = await mount(true, {
			label: "Save",
			failed: "Could not be saved",
			refused: { 507: "Your saved posts are full" },
		});
		let events: Array<{ failed: boolean; settled: boolean; status: number | null }> = [];
		form.addEventListener("ui:optimistic-toggle", (event) =>
			events.push({ failed: event.failed, settled: event.settled, status: event.status }),
		);

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(form.querySelector('[role="status"]')?.textContent).toBe("Could not be saved");
		expect(button(form).getAttribute("aria-pressed")).toBe("true");
		expect(events).toEqual([
			{ failed: false, settled: false, status: null },
			{ failed: true, settled: true, status: null },
		]);
	});

	test("reports the status of a confirmed change", async () => {
		answer(204);
		let form = await mount(false);
		let statuses: Array<number | null> = [];
		form.addEventListener("ui:optimistic-toggle", (event) => statuses.push(event.status));

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(statuses).toEqual([null, 204]);
	});

	test("names the control by the pressed label while on", async () => {
		answer(204, 100);
		let form = await mount(false, {
			label: "Mark as read",
			pressed: "Mark as unread",
			failed: "Failed",
		});
		expect(button(form).title).toBe("Mark as read");
		expect(button(form).innerText).toBe("Mark as read");

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 30));

		expect(button(form).title).toBe("Mark as unread");
		expect(button(form).innerText).toBe("Mark as unread");
		expect(button(form).getAttribute("aria-pressed")).toBe("true");
	});

	test("renders the pressed label when the server says it is on", async () => {
		let form = await mount(true, { label: "Save", pressed: "Unsave", failed: "Failed" });

		expect(button(form).title).toBe("Unsave");
		expect(button(form).innerText).toBe("Unsave");
	});

	test("puts the accessible name back with the state on a refusal", async () => {
		answer(500, 150);
		let mounted = render(
			<OptimisticToggle
				action="/posts/42/star"
				name="starred"
				pressed={false}
				labels={{ label: "Star", pressed: "Unstar", failed: "Failed" }}
			>
				<OptimisticToggle.On>★</OptimisticToggle.On>
				<OptimisticToggle.Off>☆</OptimisticToggle.Off>
			</OptimisticToggle>,
		);
		cleanups.push(mounted.cleanup);
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let form = mounted.container.querySelector("form")!;
		expect(button(form).getAttribute("aria-label")).toBe("Star");

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 30));
		expect(button(form).getAttribute("aria-label")).toBe("Unstar");
		expect(button(form).title).toBe("Unstar");

		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(button(form).getAttribute("aria-label")).toBe("Star");
		expect(button(form).title).toBe("Star");
	});

	test("clears the failure on the next press", async () => {
		answer(500);
		let form = await mount(false);

		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));
		expect(form.hasAttribute("data-failed")).toBe(true);

		WORKER.resetHandlers();
		answer(200);
		button(form).click();
		await new Promise((resolve) => setTimeout(resolve, 200));

		expect(form.hasAttribute("data-failed")).toBe(false);
		expect(button(form).getAttribute("aria-pressed")).toBe("true");
	});

	test("a toggle reused for another record takes that record's state, not the last press", async () => {
		answer(200);
		let toggle = (action: string) => (
			<OptimisticToggle
				action={action}
				name="starred"
				pressed={false}
				labels={{ label: "Star", failed: "Failed" }}
			/>
		);
		let mounted = render(toggle("/posts/42/star"));
		cleanups.push(mounted.cleanup);
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let form = mounted.container.querySelector("form")!;
		button(form).click();
		await expect.poll(() => received.length).toBe(1);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(button(form).dataset.color).toBe("brand");

		mounted.root.render(toggle("/posts/43/star"));
		await new Promise((resolve) => requestAnimationFrame(resolve));

		expect(form.hasAttribute("data-pressed")).toBe(false);
		expect(button(form).dataset.color).toBe("neutral");
		expect(button(form).getAttribute("aria-pressed")).toBe("false");
	});
});

describe("OptimisticToggle variant", () => {
	test("draws a solid button that stays neutral while off and takes the brand once on", async () => {
		WORKER.use(http.post("/people/hana/follow", () => new HttpResponse(null, { status: 204 })));
		let mounted = render(
			<OptimisticToggle
				action="/people/hana/follow"
				name="following"
				pressed={false}
				variant="solid"
				labels={{ label: "Follow Hana", pressed: "Unfollow Hana", failed: "Failed" }}
			>
				<OptimisticToggle.On>Following</OptimisticToggle.On>
				<OptimisticToggle.Off>Follow</OptimisticToggle.Off>
			</OptimisticToggle>,
		);
		cleanups.push(mounted.cleanup);
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let form = mounted.container.querySelector("form")!;

		expect(button(form).dataset.variant).toBe("solid");
		expect(button(form).dataset.color).toBe("neutral");
		button(form).click();
		await expect.poll(() => button(form).dataset.color).toBe("brand");
		expect(button(form).dataset.variant).toBe("solid");
	});

	test("stays a ghost button when no variant is given", async () => {
		let form = await mount();

		expect(button(form).dataset.variant).toBe("ghost");
	});
});

describe("OptimisticToggle in a crowded row", () => {
	test("keeps its button and icon whole beside text that wants the whole line", () => {
		let host = document.createElement("div");
		host.style.width = "200px";
		document.body.appendChild(host);
		let mounted = render(
			<div style={{ display: "flex" }}>
				<OptimisticToggle
					action="/posts/42/star"
					name="starred"
					pressed={false}
					labels={{ label: "Star", failed: "Failed" }}
				>
					<OptimisticToggle.Off>
						<svg width="16" height="16" />
					</OptimisticToggle.Off>
					<OptimisticToggle.On>
						<svg width="16" height="16" />
					</OptimisticToggle.On>
				</OptimisticToggle>
				<p>{"A conversation with a long subject that wraps ".repeat(4)}</p>
			</div>,
			{ container: host },
		);
		cleanups.push(mounted.cleanup);
		let icon = [...host.querySelectorAll("svg")].find((svg) => svg.getClientRects().length > 0)!;
		expect(icon.getBoundingClientRect().width).toBe(16);
		let submit = host.querySelector('button[type="submit"]')!;
		expect(submit.scrollWidth).toBeLessThanOrEqual(submit.clientWidth);
	});
});

describe("OptimisticToggle content", () => {
	test("centres a glyph on the button, however the caller boxes it", () => {
		let mounted = render(
			<OptimisticToggle
				action="/posts/42/star"
				name="starred"
				pressed={false}
				labels={{ label: "Star", failed: "Failed" }}
			>
				<OptimisticToggle.Off>
					<span style="display: inline-flex">
						<svg width="16" height="16" />
					</span>
				</OptimisticToggle.Off>
			</OptimisticToggle>,
		);
		cleanups.push(mounted.cleanup);
		let middle = (element: Element) => {
			let box = element.getBoundingClientRect();
			return box.top + box.height / 2;
		};
		let submit = mounted.container.querySelector('button[type="submit"]')!;

		expect(middle(submit.querySelector("svg")!)).toBeCloseTo(middle(submit), 1);
	});
});
