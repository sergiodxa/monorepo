/**
 * Walks a list of posts the way a reader does, in a browser that lays it out and scrolls it:
 * the parts below arrive before the rows run out, the parts above arrive as somebody turns
 * back to them without moving what they are reading, and the address follows them both ways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page as browser } from "vitest/browser";

import type { Timeline as TimelineView } from "~/resources/views/timeline";

import Timeline from "~/resources/views/timeline";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The list's copy, of which only the two links matter here. */
const COPY: TimelineView.Copy = {
	markRead: "Mark as read",
	markUnread: "Mark as unread",
	read: "Read",
	markFailed: "Failed",
	save: "Save",
	unsave: "Remove from saved",
	saveFailed: "Failed",
	saveFull: "Full",
	saved: "Saved",
	flagged: "Flagged",
	readHere: "Read here",
	newer: "Newer posts",
	older: "Older posts",
	end: "You have reached the end.",
};

/** Rows on one page, enough for a page to be several screens tall. */
const PAGE_SIZE = 100;

/** Pages in the whole list, numbered from one. */
const LAST_PAGE = 5;

/** The address a page of the list answers on. */
function address(number: number): string {
	return number === 1 ? "/reading" : `/reading?page=${number}`;
}

/** The address a page is fetched from to continue the list one way. */
function part(number: number, frame: "older" | "newer"): string {
	return `/reading?page=${number}&frame=${frame}`;
}

/**
 * One page as the server sends it: whole, or as the part continuing a list already on screen,
 * which carries the way on in its own direction alone.
 */
async function html(number: number, frame: "older" | "newer" | null): Promise<string> {
	let next = number === LAST_PAGE || frame === "newer" ? null : number + 1;
	let prev = number === 1 || frame === "older" ? null : number - 1;

	let node = (
		<Timeline
			copy={COPY}
			returnTo={address(number)}
			pageUrl={address(number)}
			joinsBelow={frame === "newer"}
			cursors={{
				next: next === null ? null : address(next),
				prev: prev === null ? null : address(prev),
			}}
			continueSrc={next === null ? null : part(next, "older")}
			resumeSrc={prev === null ? null : part(prev, "newer")}
			entries={Array.from({ length: PAGE_SIZE }, (_, index) => ({
				id: `${number}-${index}`,
				title: `Post ${number}-${index}`,
				url: null,
				ping: null,
				readHref: null,
				source: null,
				summary: null,
				time: "2h",
				timeLabel: "2 January 2026",
				dateTime: "2026-01-02T12:00:00.000Z",
				isRead: false,
				isSaved: false,
				isFlagged: false,
				isFixed: true,
			}))}
		/>
	);

	return await new Response(renderToStream(node)).text();
}

/** The islands a list carries, as the browser entry finds them. */
const CLIENT_MODULES: Record<string, () => Promise<unknown>> = {
	"/resources/components/newer-part.tsx": () => import("~/resources/components/newer-part"),
	"/resources/components/older-part.tsx": () => import("~/resources/components/older-part"),
	"/resources/components/post-rows.tsx": () => import("~/resources/components/post-rows"),
};

let runtime: ReturnType<typeof run> | null = null;

/** Every part fetched so far, in order. */
let fetched: string[] = [];

/** What the list scrolls in: the page on a phone, the app shell's content panel on a wide screen. */
type Scroller = "page" | "panel";

/** The panel the list scrolls in, or `null` while the page itself scrolls. */
function panel(): HTMLElement | null {
	return document.querySelector<HTMLElement>("#panel");
}

/** Moves whatever the list scrolls in, as a wheel or a finger would. */
function scrollList(top: number): void {
	(panel() ?? window).scrollBy({ top, behavior: "instant" });
}

/** Opens the list at one of its pages, as a visit or a reload would. */
async function open(number: number, scroller: Scroller): Promise<void> {
	await browser.viewport(scroller === "panel" ? 1024 : 414, 800);
	history.replaceState(null, "", address(number));

	/** The page's own header stands above the posts, as tall as the app draws it. */
	let list = `<header style="block-size: 400px"></header>${await html(number, null)}`;
	document.body.innerHTML =
		scroller === "panel"
			? `<div id="panel" style="block-size: 100dvh; overflow-y: auto; overflow-anchor: none">${list}</div>`
			: list;

	runtime = run({
		async loadModule(moduleUrl, exportName) {
			let load = CLIENT_MODULES[new URL(moduleUrl, location.href).pathname];
			if (!load) throw new Error(`Unknown client entry module: ${moduleUrl}`);
			return Reflect.get((await load()) as object, exportName) as never;
		},
		async resolveFrame(src) {
			fetched.push(src);
			let params = new URL(src, location.href).searchParams;
			return await html(Number(params.get("page")), params.get("frame") as "older" | "newer");
		},
	});

	await runtime.ready();
	await settle();
}

/** Lets the browser lay out, paint and report its crossings. */
async function settle(): Promise<void> {
	for (let frame = 0; frame < 4; frame += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/** The titles on the page, in reading order. */
function titles(): string[] {
	return Array.from(document.querySelectorAll("li[data-post] h2"), (title) =>
		(title.textContent ?? "").trim(),
	);
}

/** The titles the given pages hold together, each of them once. */
function titlesOf(...numbers: number[]): string[] {
	return numbers.flatMap((number) =>
		Array.from({ length: PAGE_SIZE }, (_, index) => `Post ${number}-${index}`),
	);
}

/** The row of one post. */
function row(title: string): HTMLElement {
	let found = Array.from(document.querySelectorAll<HTMLElement>("li[data-post]")).find(
		(candidate) => candidate.querySelector("h2")?.textContent?.trim() === title,
	);
	if (!found) throw new Error(`No row for ${title}`);
	return found;
}

/** Scrolls until `title` sits at the top of the screen, `offset` pixels below its edge. */
async function scrollToPost(title: string, offset = 0): Promise<void> {
	scrollList(row(title).getBoundingClientRect().top - offset);
	await settle();
}

/** The address bar, without the origin. */
function place(): string {
	return location.pathname + location.search;
}

/** The address the test runner opened its page on, put back once a test has moved it. */
let origin: string;

beforeEach(() => {
	origin = location.href;
	fetched = [];
	document.body.style.overflowAnchor = "none";
});

afterEach(() => {
	runtime?.dispose();
	runtime = null;
	document.body.innerHTML = "";
	document.body.style.overflowAnchor = "";
	scrollTo({ top: 0, behavior: "instant" });
	history.replaceState(null, "", origin);
});

describe("what the server sends", () => {
	test("carries both links, for a browser running no script", async () => {
		let body = await html(3, null);

		expect(body).toMatch(/<a[^>]*href="\/reading\?page=2"[^>]*rel="prev"/);
		expect(body).toMatch(/<a[^>]*href="\/reading\?page=4"[^>]*rel="next"/);
		expect(body).not.toContain("Post 2-0");
		expect(body).not.toContain("Post 4-0");
	});
});

describe.each(["page", "panel"] as const)("reading down, scrolling the %s", (scroller) => {
	test("leaves the older posts alone while they are far below", async () => {
		await open(1, scroller);

		expect(fetched).toEqual([]);
		expect(titles()).toEqual(titlesOf(1));
	});

	test("brings the older posts before the last row is on screen", async () => {
		await open(1, scroller);

		let last = row(`Post 1-${PAGE_SIZE - 1}`);
		scrollList(last.getBoundingClientRect().top - innerHeight - 200);

		await vi.waitFor(() => expect(titles()).toEqual(titlesOf(1, 2)));
		expect(last.getBoundingClientRect().top).toBeGreaterThan(innerHeight);
		expect(fetched).toEqual([part(2, "older")]);
	});

	test("carries the part being read in the address, in one history entry", async () => {
		await open(1, scroller);
		let entries = history.length;

		await scrollToPost(`Post 1-${PAGE_SIZE - 1}`);
		await vi.waitFor(() => expect(titles()).toEqual(titlesOf(1, 2)));
		expect(place()).toBe("/reading");

		await scrollToPost("Post 2-5");
		await vi.waitFor(() => expect(place()).toBe("/reading?page=2"));

		await scrollToPost(`Post 2-${PAGE_SIZE - 1}`);
		await vi.waitFor(() => expect(titles()).toEqual(titlesOf(1, 2, 3)));
		await scrollToPost("Post 3-5");
		await vi.waitFor(() => expect(place()).toBe("/reading?page=3"));

		await scrollToPost("Post 2-5");
		await vi.waitFor(() => expect(place()).toBe("/reading?page=2"));

		await scrollToPost("Post 1-5");
		await vi.waitFor(() => expect(place()).toBe("/reading"));

		expect(history.length).toBe(entries);
	});
});

describe.each(["page", "panel"] as const)("reading up, scrolling the %s", (scroller) => {
	test("waits for the reader to leave the top and come back", async () => {
		await open(3, scroller);

		expect(document.querySelector('a[rel="prev"]')).not.toBeNull();
		expect(fetched).toEqual([]);

		await scrollToPost("Post 3-2");
		await scrollToPost("Post 3-0", 40);

		expect(fetched).toEqual([]);
		expect(titles()).toEqual(titlesOf(3));
		expect(place()).toBe("/reading?page=3");
	});

	test("brings the newer posts above without moving the one being read", async () => {
		await open(3, scroller);

		for (let [current, above] of [
			[3, [2, 3]],
			[2, [1, 2, 3]],
		] as const) {
			await scrollToPost(`Post ${current}-15`);
			await scrollToPost(`Post ${current}-1`, 20);

			let reading = row(`Post ${current}-1`);
			await vi.waitFor(() => expect(titles()).toEqual(titlesOf(...above)));
			await settle();

			expect(reading.isConnected).toBe(true);
			expect(Math.abs(reading.getBoundingClientRect().top - 20)).toBeLessThan(1);
			await vi.waitFor(() => expect(place()).toBe(address(current)));

			await scrollToPost(`Post ${current - 1}-20`);
			await vi.waitFor(() => expect(place()).toBe(address(current - 1)));
		}

		expect(fetched).toEqual([part(2, "newer"), part(1, "newer")]);

		await scrollToPost("Post 3-5");
		await vi.waitFor(() => expect(place()).toBe("/reading?page=3"));
	});

	test("keeps the newest part in the address up to the top of the page", async () => {
		await open(2, scroller);
		await scrollToPost("Post 2-15");
		await scrollToPost("Post 2-1", 20);
		await vi.waitFor(() => expect(titles()).toEqual(titlesOf(1, 2)));

		/** In one jump, as the Home key makes it. */
		scrollList(-100_000);
		await settle();

		expect(row("Post 1-0").getBoundingClientRect().top).toBeGreaterThan(300);
		await vi.waitFor(() => expect(place()).toBe("/reading"));
	});

	test("never paints the posts being read out of place", async () => {
		await open(3, scroller);
		await scrollToPost("Post 3-15");

		let reading = row("Post 3-1");
		let painted: number[] = [];
		let isWatching = true;

		/** Read after layout corrections, in the task that follows each painted frame. */
		let channel = new MessageChannel();
		channel.port1.onmessage = () => painted.push(reading.getBoundingClientRect().top);
		requestAnimationFrame(function watch() {
			if (!isWatching) return;
			channel.port2.postMessage(null);
			requestAnimationFrame(watch);
		});

		await scrollToPost("Post 3-1", 20);
		painted.length = 0;
		await vi.waitFor(() => expect(titles()).toEqual(titlesOf(2, 3)));
		await settle();
		isWatching = false;

		expect(painted.length).toBeGreaterThan(0);
		for (let top of painted) expect(Math.abs(top - 20)).toBeLessThan(1);
	});
});
