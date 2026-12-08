/**
 * Drives the auto-refresh control in a real browser: the interval menu as links marking the
 * choice from the URL, a cookie-backed value, and the time island reloading on its interval,
 * resting while the tab is hidden and rewriting the time after each reload.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";

import { AutoRefresh } from "./auto-refresh.js";
import { autoRefresh } from "./mixins/auto-refresh.js";

const OPTIONS = [
	{ value: 0, label: "Off" },
	{ value: 10, label: "10s" },
	{ value: 30, label: "30s" },
	{ value: 60, label: "1m" },
	{ value: 300, label: "5m" },
];

/** Which parts a test draws: the menu and time, the choices row alone, or the time alone. */
type Show = "all" | "choices" | "status";

/** The options as parts. */
function Options() {
	return () =>
		OPTIONS.map((option) => (
			<AutoRefresh.Option value={option.value}>{option.label}</AutoRefresh.Option>
		));
}

const REFRESHED = new Date("2026-11-01T10:00:00Z");

let mounted: RenderResult | undefined;
let hidden = false;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
	hidden = false;
	vi.useRealTimers();
	vi.restoreAllMocks();
});

/** Mounts the control for `url`, drawing the parts `show` names, with any extra props. */
function mount(
	url: string,
	props: Partial<AutoRefresh.Props> & { show?: Show; label?: string } = {},
): HTMLElement {
	let { show = "all", label = "Updated", ...rest } = props;
	let current = rest.value ?? Number(new URL(url, "http://x").searchParams.get("refresh") ?? 0);
	let value = OPTIONS.find((option) => option.value === current)?.label;
	mounted = render(
		<AutoRefresh
			id="runs"
			url={url}
			refreshedAt={REFRESHED}
			locale="en-US"
			timeZone="UTC"
			{...rest}
		>
			{show === "all" ? (
				<>
					<AutoRefresh.Trigger>
						Auto-refresh<AutoRefresh.Value>{value}</AutoRefresh.Value>
					</AutoRefresh.Trigger>
					<AutoRefresh.Menu aria-label="Auto-refresh">
						<Options />
					</AutoRefresh.Menu>
				</>
			) : null}
			{show === "choices" ? (
				<AutoRefresh.Choices>
					<AutoRefresh.Label>Auto-refresh</AutoRefresh.Label>
					<Options />
				</AutoRefresh.Choices>
			) : null}
			{show === "choices" ? null : <AutoRefresh.Status label={label} />}
		</AutoRefresh>,
	);
	return mounted.container;
}

/** The menu's items as [href, checked] pairs. */
function items(): [string | null, string | null][] {
	return [...document.querySelectorAll("#runs-menu a")].map((item) => [
		item.getAttribute("href"),
		item.getAttribute("aria-checked"),
	]);
}

/** Flips the page's visibility the way switching tabs does. */
function setHidden(value: boolean): void {
	hidden = value;
	document.dispatchEvent(new Event("visibilitychange"));
}

describe("AutoRefresh", () => {
	test("offers each interval as a link and marks the URL's choice", () => {
		let host = mount("/runs?status=failed&refresh=30");

		expect(host.querySelector('[data-slot="auto-refresh-trigger"]')?.textContent).toBe(
			"Auto-refresh30s",
		);
		expect(items()).toEqual([
			["/runs?status=failed", "false"],
			["/runs?status=failed&refresh=10", "false"],
			["/runs?status=failed&refresh=30", "true"],
			["/runs?status=failed&refresh=60", "false"],
			["/runs?status=failed&refresh=300", "false"],
		]);
		expect(host.querySelector('[data-slot="auto-refresh"]')?.getAttribute("data-interval")).toBe(
			"30",
		);
	});

	test("falls back to the default for a URL value that is not a number of seconds", () => {
		let host = mount("/runs?refresh=soon", { defaultValue: 60, value: undefined });

		expect(host.querySelector('[data-slot="auto-refresh"]')?.getAttribute("data-interval")).toBe(
			"60",
		);
		expect(items()[3]).toEqual(["/runs", "true"]);
	});

	test("reads a cookie-held value and links through hrefFor", () => {
		mount("/runs?refresh=10", {
			value: 300,
			hrefFor: (seconds) => `/preferences/refresh?seconds=${seconds}`,
		});

		expect(items()[4]).toEqual(["/preferences/refresh?seconds=300", "true"]);
		expect(items()[1]?.[1]).toBe("false");
	});

	test("shows when the list was last fetched", () => {
		let host = mount("/runs");
		let time = host.querySelector("time")!;

		expect(host.querySelector('[data-slot="auto-refresh-status"]')?.textContent).toBe(
			"Updated 10:00:00 AM",
		);
		expect(time.dateTime).toBe("2026-11-01T10:00:00.000Z");
	});

	test("places the time where the updated template's {time} sits", () => {
		let host = mount("/runs", {
			label: "Actualizado a las {time} (UTC)",
		});
		let status = host.querySelector('[data-slot="auto-refresh-status"]')!;

		expect(status.textContent).toBe("Actualizado a las 10:00:00 AM (UTC)");
		expect(status.querySelector("time")?.textContent).toBe("10:00:00 AM");
	});

	test("draws the intervals alone as a row of links for a menu, marking the choice", () => {
		let host = mount("/runs?status=failed&refresh=30", { show: "choices" });
		let links = [
			...host.querySelectorAll<HTMLAnchorElement>('[data-slot="auto-refresh-choices"] a'),
		];

		expect(host.querySelector('[data-slot="auto-refresh-trigger"]')).toBeNull();
		expect(host.querySelector('[data-slot="auto-refresh-status"]')).toBeNull();
		let choices = host.querySelector('[data-slot="auto-refresh-choices"]')!;
		expect(document.getElementById(choices.getAttribute("aria-labelledby")!)?.textContent).toBe(
			"Auto-refresh",
		);
		expect(links.map((link) => link.textContent)).toEqual(["Off", "10s", "30s", "1m", "5m"]);
		expect(links[1]?.getAttribute("href")).toBe("/runs?status=failed&refresh=10");
		expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([
			null,
			null,
			"true",
			null,
			null,
		]);
	});

	test("draws the time alone for a status slot", () => {
		let host = mount("/runs?refresh=30", { show: "status" });

		expect(host.querySelector('[data-slot="auto-refresh-trigger"]')).toBeNull();
		expect(host.querySelector('[data-slot="auto-refresh-choices"]')).toBeNull();
		expect(host.querySelector('[data-slot="auto-refresh-status"]')?.textContent).toBe(
			"Updated 10:00:00 AM",
		);
		expect(host.querySelector('[data-slot="auto-refresh"]')?.getAttribute("data-interval")).toBe(
			"30",
		);
	});

	test("keeps the template around the time after each reload", async () => {
		vi.useFakeTimers({ now: REFRESHED });
		let host = mount("/runs", {
			value: 10,
			frame: "runs",
			label: "{time} — last fetch",
		});
		let status = host.querySelector('[data-slot="auto-refresh-status"]')!;

		await vi.advanceTimersByTimeAsync(10_000);
		expect(status.querySelector("time")?.dateTime).toBe("2026-11-01T10:00:10.000Z");
		expect(status.textContent).toMatch(/^\S.* — last fetch$/);
	});
});

describe("AutoRefresh parts", () => {
	test("joins a choices row's options into one track at the row's end", () => {
		let host = mount("/runs?refresh=30", { show: "choices" });
		let row = host.querySelector('[data-slot="auto-refresh-choices"]')!.getBoundingClientRect();
		let cells = [...host.querySelectorAll<HTMLElement>("[data-auto-refresh-part=option]")];
		let first = cells[0]!.getBoundingClientRect();
		let last = cells.at(-1)!.getBoundingClientRect();

		expect(Math.abs(last.right - row.right)).toBeLessThan(1);
		for (let [index, cell] of cells.slice(1).entries()) {
			expect(cell.getBoundingClientRect().left).toBeCloseTo(
				cells[index]!.getBoundingClientRect().right,
				0,
			);
		}
		expect(first.left).toBeGreaterThan(row.left);
	});

	test("draws an option alone as a menu radio linking to the default address", () => {
		mounted = render(
			<AutoRefresh.Menu aria-label="Auto-refresh">
				<AutoRefresh.Option value={30}>30s</AutoRefresh.Option>
			</AutoRefresh.Menu>,
		);
		let item = mounted.container.querySelector("a")!;

		expect(item.getAttribute("role")).toBe("menuitemradio");
		expect(item.getAttribute("href")).toBe("/?refresh=30");
	});
});

describe(autoRefresh.name, () => {
	/** Mounts a bare `<time>` running the mixin with a counting reload. */
	function mountTime(every: number): { time: HTMLTimeElement; reloads: () => number } {
		let count = 0;
		vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
		mounted = render(
			<time
				dateTime={new Date().toISOString()}
				mix={[
					autoRefresh({
						every,
						locale: "en-US",
						reload: async () => {
							count++;
						},
					}),
				]}
			>
				then
			</time>,
		);
		return { time: mounted.container.querySelector("time")!, reloads: () => count };
	}

	test("rewrites the server's time in the reader's own time zone once hydrated", () => {
		vi.useFakeTimers({ now: new Date("2026-11-01T10:00:00Z") });
		let { time } = mountTime(0);
		let local = new Intl.DateTimeFormat("en-US", { timeStyle: "medium" }).format(
			new Date("2026-11-01T10:00:00Z"),
		);

		expect(time.textContent).toBe(local);
	});

	test("reloads on the chosen interval and rewrites the time", async () => {
		vi.useFakeTimers({ now: new Date("2026-11-01T10:00:00Z") });
		let { time, reloads } = mountTime(30_000);

		await vi.advanceTimersByTimeAsync(29_999);
		expect(reloads()).toBe(0);
		await vi.advanceTimersByTimeAsync(1);
		expect(reloads()).toBe(1);
		expect(time.dateTime).toBe("2026-11-01T10:00:30.000Z");
		expect(time.textContent).not.toBe("then");
	});

	test("rests while the tab is hidden and catches up once it is shown", async () => {
		vi.useFakeTimers({ now: new Date("2026-11-01T10:00:00Z") });
		let { time, reloads } = mountTime(10_000);

		setHidden(true);
		expect(time.hasAttribute("data-paused")).toBe(true);
		await vi.advanceTimersByTimeAsync(60_000);
		expect(reloads()).toBe(0);

		setHidden(false);
		await vi.advanceTimersByTimeAsync(0);
		expect(reloads()).toBe(1);
		expect(time.hasAttribute("data-paused")).toBe(false);
	});

	test("never reloads when off", async () => {
		vi.useFakeTimers();
		let { reloads } = mountTime(0);

		await vi.advanceTimersByTimeAsync(600_000);
		expect(reloads()).toBe(0);
	});
});
