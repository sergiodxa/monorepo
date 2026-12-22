/**
 * Tests the heart on a comment: it fills on the tap and bursts only then, takes the server's
 * count, goes back when a send fails, settles quick taps on the last one, and stays filled on
 * the shared thread for a reader who liked the comment on this device.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { render } from "remix/component/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import STYLES from "~/resources/css/story-comments.css?raw";

import { CommentLike } from "./comment-like";

/** The comment every heart here is on. */
const COMMENT = "01a28d81-1b97-7482-b9ea-d8335c0af136";

/** Where the heart posts. */
const ACTION = `/stories/comments/${COMMENT}/like`;

const WORKER = setupWorker();

let view: RenderResult | undefined;

/** Renders the heart as a thread shows it, the shared one unless `personal`. */
function mount(count: number, liked = false, personal = false): HTMLButtonElement {
	view = render(
		<article class="comment">
			<CommentLike
				comment={COMMENT}
				action={ACTION}
				count={count}
				liked={liked}
				personal={personal}
			/>
		</article>,
	);
	return view.container.querySelector("button")!;
}

/** What the heart shows: whether it is filled, and its count. */
function shows(button: HTMLButtonElement): [boolean, string] {
	return [
		button.getAttribute("aria-pressed") === "true",
		button.querySelector(".comment-like-count")!.textContent,
	];
}

beforeAll(() => WORKER.start({ quiet: true, onUnhandledRequest: "bypass" }));
afterAll(() => WORKER.stop());
beforeEach(() => localStorage.clear());
afterEach(() => {
	view?.cleanup();
	WORKER.resetHandlers();
});

describe("CommentLike", () => {
	test("fills and bursts on the tap, then takes the count the server answers", async () => {
		let release = Promise.withResolvers<void>();
		let sent: Array<unknown> = [];
		WORKER.use(
			http.post(ACTION, async ({ request }) => {
				sent.push((await request.formData()).get("like"));
				await release.promise;
				return HttpResponse.json({ count: 6, liked: true });
			}),
		);
		let button = mount(2);
		button.click();
		await vi.waitFor(() => expect(shows(button)).toEqual([true, "3"]));
		expect(button.hasAttribute("data-burst")).toBe(true);
		release.resolve();
		await vi.waitFor(() => expect(shows(button)).toEqual([true, "6"]));
		expect(sent).toEqual(["give"]);
	});

	test("goes back when the like cannot be saved", async () => {
		let release = Promise.withResolvers<void>();
		WORKER.use(
			http.post(ACTION, async () => {
				await release.promise;
				return new HttpResponse(null, { status: 500 });
			}),
		);
		let button = mount(2);
		button.click();
		await vi.waitFor(() => expect(shows(button)).toEqual([true, "3"]));
		release.resolve();
		await vi.waitFor(() => expect(shows(button)).toEqual([false, "2"]));
	});

	test("goes back when the server does not count the like", async () => {
		let release = Promise.withResolvers<void>();
		WORKER.use(
			http.post(ACTION, async () => {
				await release.promise;
				return HttpResponse.json({ count: 30, liked: false });
			}),
		);
		let button = mount(30);
		button.click();
		await vi.waitFor(() => expect(shows(button)).toEqual([true, "31"]));
		release.resolve();
		await vi.waitFor(() => expect(shows(button)).toEqual([false, "30"]));
	});

	test("settles quick taps on the last one", async () => {
		let release = Promise.withResolvers<void>();
		let sent: Array<unknown> = [];
		WORKER.use(
			http.post(ACTION, async ({ request }) => {
				let like = (await request.formData()).get("like");
				sent.push(like);
				await release.promise;
				return HttpResponse.json({ count: like === "give" ? 1 : 0, liked: like === "give" });
			}),
		);
		let button = mount(0);
		button.click();
		await vi.waitFor(() => expect(sent).toEqual(["give"]));
		button.click();
		await vi.waitFor(() => expect(shows(button)).toEqual([false, ""]));
		release.resolve();
		await vi.waitFor(() => expect(sent).toEqual(["give", "remove"]));
		await vi.waitFor(() => expect(localStorage.getItem("story-comments:liked")).toBe("[]"));
		expect(shows(button)).toEqual([false, ""]);
	});

	test("stays filled, without a burst, on the shared thread of a device that liked it", async () => {
		WORKER.use(http.post(ACTION, () => HttpResponse.json({ count: 1, liked: true })));
		let button = mount(0);
		button.click();
		await vi.waitFor(() =>
			expect(localStorage.getItem("story-comments:liked")).toBe(JSON.stringify([COMMENT])),
		);
		view!.cleanup();

		button = mount(0);
		await vi.waitFor(() => expect(shows(button)).toEqual([true, "1"]));
		expect(button.hasAttribute("data-burst")).toBe(false);
	});

	test("believes a thread rendered for the reader over the device's note", async () => {
		localStorage.setItem("story-comments:liked", JSON.stringify([COMMENT]));
		let button = mount(4, false, true);
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(shows(button)).toEqual([false, "4"]);
	});

	test("is a bare heart, without the look of the thread's other submit buttons", () => {
		let style = document.createElement("style");
		style.textContent = STYLES;
		document.head.appendChild(style);
		let button = mount(1);
		view!.container.className = "comment-thread";
		let look = getComputedStyle(button);
		expect(look.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		expect(look.borderTopWidth).toBe("0px");
		expect(look.paddingInline).toBe("0px");
		style.remove();
	});

	test("keeps the heart in place as its count grows", async () => {
		let style = document.createElement("style");
		style.textContent = `${STYLES} article { width: 300px } .comment-like { float: right }`;
		document.head.appendChild(style);
		let edge = (button: HTMLButtonElement) =>
			button.querySelector("svg")!.getBoundingClientRect().right;
		let empty = edge(mount(0));
		view!.cleanup();
		expect(edge(mount(1234))).toBe(empty);
		style.remove();
	});
});
