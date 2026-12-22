/**
 * Tests for the monitor status hydrated on a page the way a first monitor's visit leaves it: the
 * confetti a first `up` earns, thrown once the page agrees with it, and the results, visits and
 * departures that throw none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime, RemixNode } from "remix/component";

import { createTranslator } from "@sdxc/i18n";
import { setIntl } from "@sdxc/i18n/ui";
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import en from "~/resources/locales/en";

import { POLL_TIMEOUT_MS } from "./wait-for-check";

/** Each burst thrown, as the options it was thrown with and the page's text at that moment. */
let bursts: { from: Element; colors: string[]; page: string }[] = [];

vi.doMock("@sdxc/confetti", () => ({
	confetti: async (options: { from: Element; colors: string[] }) => {
		bursts.push({ ...options, page: document.body.textContent ?? "" });
	},
}));

let { MonitorStatus } = await import("./monitor-status");

type Status = Parameters<typeof MonitorStatus>[0]["props"]["status"];

/** The run-status route of the monitor whose page is open. */
const STATUS_URL = "/app/acme/monitors/first/run-status";

/** What the run-status route answers, `null` until the first check lands. */
let lastStatus: "up" | "down" | "degraded" | null = null;

/** How many times the page asked for its monitor's status. */
let polls = 0;

let worker = setupWorker(
	http.get(`*/run-status`, () => {
		polls += 1;
		return HttpResponse.json({ status: lastStatus, checkedAt: lastStatus && 1_700_000_000_000 });
	}),
);

let app: AppRuntime | undefined;

/** The page the server answers the next in-place reload with. */
let reloadedPage: () => Promise<RemixNode> | RemixNode;

/** How many times the page reloaded itself in place. */
let reloads = 0;

beforeAll(async () => {
	await worker.start({ onUnhandledRequest: "bypass", quiet: true });
	setIntl(
		createTranslator({ resources: { en }, supportedLanguages: ["en"], fallbackLanguage: "en" })()
			.intl,
	);
});

beforeEach(() => {
	/** Only the clock the poll waits on is faked, so requests and rendering run for real. */
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
	bursts = [];
	lastStatus = null;
	polls = 0;
	reloads = 0;
	reloadedPage = () => page(lastStatus ?? "unknown", false, "Checked just now");
});

afterEach(() => {
	app?.dispose();
	app = undefined;
	vi.useRealTimers();
	document.body.innerHTML = "";
});

afterAll(() => worker.stop());

/** The monitor page's body, with a line standing in for the rows and cards a check changes. */
function page(status: Status, celebrate: boolean, checked: string, statusUrl = STATUS_URL) {
	return (
		<main style="block-size: 200px; overflow-y: auto">
			<MonitorStatus status={status} statusUrl={statusUrl} celebrate={celebrate} />
			<p style="block-size: 600px">{checked}</p>
		</main>
	);
}

/** Opens the page as the server rendered it, scrolled down by `scrolled`, and hydrates it. */
async function open(status: Status, celebrate: boolean, scrolled = 0) {
	document.body.innerHTML = await new Response(
		renderToStream(page(status, celebrate, "Never checked")),
	).text();
	document.querySelector("main")!.scrollTop = scrolled;
	app = run({
		loadModule: () => MonitorStatus,
		resolveFrame: async () => {
			reloads += 1;
			return renderToStream(
				<html lang="en">
					<head />
					<body>{await reloadedPage()}</body>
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
		await settle();
	}
}

/** Gives a real request and the render after it time to finish while the page's clock is held. */
async function settle() {
	for (let frame = 0; frame < 3; frame++) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/** The status indicator on the page. */
function indicator(): HTMLElement {
	return document.querySelector<HTMLElement>('[data-slot="status-dot"]')!;
}

describe("MonitorStatus", () => {
	test("throws confetti from the status once the first check comes back up", async () => {
		await open("unknown", true);
		await pass(3000);
		expect(polls).toBeGreaterThan(0);
		expect(bursts).toEqual([]);

		lastStatus = "up";
		await pass(3000);

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(bursts[0]!.from).toBe(indicator());
		expect(bursts[0]!.page).toContain("Up");
		expect(bursts[0]!.page).toContain("Checked just now");
		expect(indicator().dataset.color).toBe("success");
	});

	test("throws it once, though the page keeps living and reloading", async () => {
		await open("unknown", true);
		lastStatus = "up";
		await pass(3000);
		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		let answered = polls;

		await app!.frames.top.reload();
		await pass(6000);

		expect(bursts).toHaveLength(1);
		expect(polls).toBe(answered);
	});

	test("celebrates at once when the check landed before the page did", async () => {
		await open("up", true);

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(polls).toBe(0);
		expect(reloads).toBe(0);
	});

	test("brings the status into view for a visitor who arrives scrolled down", async () => {
		await open("up", true, 300);

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(document.querySelector("main")!.scrollTop).toBe(0);
	});

	test("leaves the scroll of any other visit where it is", async () => {
		await open("up", false, 300);
		await pass(1000);

		expect(document.querySelector("main")!.scrollTop).toBe(300);
	});

	test.each([
		["down", "danger", "Down"],
		["degraded", "warning", "Degraded"],
	] as const)(
		"shows a first check that came back %s without confetti",
		async (status, color, label) => {
			await open("unknown", true);
			lastStatus = status;
			await pass(3000);

			await vi.waitFor(() => expect(document.body.textContent).toContain("Checked just now"));
			expect(indicator().dataset.color).toBe(color);
			expect(indicator().textContent).toBe(label);
			expect(bursts).toEqual([]);
		},
	);

	test("gives up quietly when no result arrives in time", async () => {
		await open("unknown", true);
		await pass(POLL_TIMEOUT_MS + 3000);
		let asked = polls;

		lastStatus = "up";
		await pass(5000);

		expect(polls).toBe(asked);
		expect(reloads).toBe(0);
		expect(bursts).toEqual([]);
		expect(indicator().textContent).toBe("Unknown");
	});

	test.each(["unknown", "up"] as const)(
		"stays still on any other visit to a monitor that is %s",
		async (status) => {
			await open(status, false);
			lastStatus = "up";
			await pass(5000);

			expect(polls).toBe(0);
			expect(bursts).toEqual([]);
		},
	);

	test("stops waiting when the visitor moves to another monitor", async () => {
		await open("unknown", true);
		await pass(3000);

		reloadedPage = () => page("down", false, "Other", "/app/acme/monitors/other/run-status");
		await app!.frames.top.reload();
		let asked = polls;
		lastStatus = "up";
		await pass(5000);

		expect(polls).toBe(asked);
		expect(bursts).toEqual([]);
		expect(indicator().textContent).toBe("Down");
	});

	test("stops waiting when the visitor leaves for another page", async () => {
		await open("unknown", true);
		await pass(3000);

		reloadedPage = () => (
			<main>
				<p>Dashboard</p>
			</main>
		);
		await app!.frames.top.reload();
		let asked = polls;
		lastStatus = "up";
		await pass(5000);

		expect(polls).toBe(asked);
		expect(bursts).toEqual([]);
	});

	test("still celebrates when the page could not reload", async () => {
		await open("unknown", true);
		reloadedPage = () => Promise.reject(new Error("offline"));
		lastStatus = "up";
		await pass(3000);

		await vi.waitFor(() => expect(bursts).toHaveLength(1));
		expect(indicator().textContent).toBe("Up");
	});
});
