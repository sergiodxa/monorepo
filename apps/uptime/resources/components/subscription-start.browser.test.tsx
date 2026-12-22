/**
 * Tests for the return from a first checkout hydrated on the dashboard: the confetti a
 * confirmed subscription earns, the wait for a webhook that lands late, and the waits that end
 * without a word.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime, RemixNode } from "remix/component";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { CONFETTI_COLORS } from "./confetti-colors";
import { POLL_TIMEOUT_MS } from "./poll";

/** Each burst thrown, as the options it was thrown with and the page's text at that moment. */
let bursts: { from?: Element; colors: string[]; page: string }[] = [];

vi.doMock("@sdxc/confetti", () => ({
	confetti: async (options: { from?: Element; colors: string[] }) => {
		bursts.push({ ...options, page: document.body.textContent ?? "" });
	},
}));

let { SubscriptionStart } = await import("./subscription-start");

/** The dashboard's own address, and the one a checkout returns to. */
const PAGE_URL = "/app/acme/dashboard";
const MARKED_URL = `${PAGE_URL}?checkout=done`;

/** Whether the webhook has landed. */
let active = false;

/** How many times the page asked whether it had. */
let polls = 0;

let worker = setupWorker(
	http.get("*/subscription-status", () => {
		polls += 1;
		return HttpResponse.json({ active });
	}),
);

let app: AppRuntime | undefined;

/** The address the test page itself runs at, put back after each test. */
let testUrl = location.href;

/** The page the server answers the next in-place reload with. */
let reloadedPage: () => RemixNode;

/** Every address the page reloaded itself from. */
let reloads: string[] = [];

beforeAll(async () => {
	await worker.start({ onUnhandledRequest: "bypass", quiet: true });
});

beforeEach(() => {
	/** Only the clock the poll waits on is faked, so requests and rendering run for real. */
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
	bursts = [];
	active = false;
	polls = 0;
	reloads = [];
	reloadedPage = () => page("confirmed");
	history.replaceState(null, "", MARKED_URL);
});

afterEach(() => {
	app?.dispose();
	app = undefined;
	vi.useRealTimers();
	document.body.innerHTML = "";
	history.replaceState(null, "", testUrl);
});

afterAll(() => worker.stop());

/** The dashboard in one phase, with the banner an unsubscribed owner reads until it is confirmed. */
function page(phase: "waiting" | "confirmed" | null) {
	return (
		<main>
			{phase === "waiting" ? <p>Checks are paused</p> : null}
			{phase ? (
				<SubscriptionStart
					phase={phase}
					statusUrl="/app/acme/subscription-status"
					pageUrl={PAGE_URL}
				/>
			) : null}
			<p>Dashboard</p>
		</main>
	);
}

/** Opens the page as the server rendered it and hydrates it. */
async function open(phase: "waiting" | "confirmed") {
	document.body.innerHTML = await new Response(renderToStream(page(phase))).text();
	app = run({
		loadModule: () => SubscriptionStart,
		resolveFrame: async (src) => {
			reloads.push(src);
			return renderToStream(
				<html lang="en">
					<head />
					<body>{reloadedPage()}</body>
				</html>,
			);
		},
	});
	await app.ready();
}

/** Lets the page's clock run past `ms`, one poll at a time so each request can answer. */
async function pass(ms: number) {
	for (let elapsed = 0; elapsed < ms; elapsed += 1000) {
		await vi.advanceTimersByTimeAsync(1000);
		for (let frame = 0; frame < 3; frame++) {
			await new Promise((resolve) => requestAnimationFrame(resolve));
		}
	}
}

describe("SubscriptionStart", () => {
	test("throws one full-page burst on a confirmed subscription and drops the mark", async () => {
		await open("confirmed");

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(bursts[0]!.from).toBeUndefined();
		expect(bursts[0]!.colors).toEqual(CONFETTI_COLORS);
		await vi.waitFor(() => expect(location.pathname + location.search).toBe(PAGE_URL));

		await pass(5000);
		expect(bursts).toHaveLength(1);
		expect(polls).toBe(0);
		expect(reloads).toEqual([]);
	});

	test("waits for a late webhook and celebrates over the updated page", async () => {
		await open("waiting");
		await pass(5000);
		expect(polls).toBeGreaterThan(0);
		expect(bursts).toEqual([]);
		expect(reloads).toEqual([]);

		active = true;
		await pass(3000);

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(bursts[0]!.page).not.toContain("Checks are paused");
		expect(reloads).toEqual([new URL(MARKED_URL, location.href).href]);
		await vi.waitFor(() => expect(location.pathname + location.search).toBe(PAGE_URL));
	});

	test("updates the page without confetti when the server confirms no first subscription", async () => {
		await open("waiting");
		reloadedPage = () => page(null);
		active = true;
		await pass(3000);

		await vi.waitFor(() => expect(document.body.textContent).not.toContain("Checks are paused"));
		expect(bursts).toEqual([]);
	});

	test("gives up quietly when the webhook does not land in time", async () => {
		await open("waiting");
		await pass(POLL_TIMEOUT_MS + 3000);
		let asked = polls;

		active = true;
		await pass(5000);

		expect(polls).toBe(asked);
		expect(reloads).toEqual([]);
		expect(bursts).toEqual([]);
	});

	test("stops waiting when the owner leaves for another page", async () => {
		await open("waiting");
		await pass(3000);
		reloadedPage = () => <main>Monitors</main>;
		await app!.frames.top.reload();
		let asked = polls;

		active = true;
		await pass(5000);

		expect(polls).toBe(asked);
		expect(bursts).toEqual([]);
	});
});
