/**
 * Runs client navigation in a real browser against a mocked server: which clicks and
 * submissions it takes over, the requests the frame reload makes, the URL history shows
 * after a redirect, and the scroll restored on back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";
import type { FrameReloadOptions } from "remix/component";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { DesktopNavigation, NavigationRuntime } from "./navigation.js";

import { LOCATION_HEADER, resolveFrame } from "./client.js";
import { formRequest, historyMode, linkRequest, navigate, startNavigation } from "./navigation.js";

const WORKER = setupWorker();

/** The test page's own URL, put back after each test moves history. */
const HOME = location.href;

/** The page content and the navigation each test starts. */
const PAGE: { root?: HTMLElement; navigation?: DesktopNavigation } = {};

beforeAll(async () => {
	await WORKER.start({ quiet: true, onUnhandledRequest: "bypass" });
});

beforeEach(() => {
	let root = document.createElement("main");
	root.style.minHeight = "5000px";
	document.body.append(root);
	PAGE.root = root;
});

afterEach(() => {
	PAGE.navigation?.dispose();
	PAGE.navigation = undefined;
	PAGE.root?.remove();
	WORKER.resetHandlers();
	history.replaceState(null, "", HOME);
	window.scrollTo(0, 0);
});

afterAll(() => {
	WORKER.stop();
});

/** A top frame that resolves through the desktop resolver and renders the HTML into the page. */
interface FakeTop {
	src: string;
	reloads: FrameReloadOptions[];
	reload(options?: FrameReloadOptions): Promise<AbortSignal>;
}

/** Starts navigation over a fake runtime whose top frame renders into the test's root. */
function start(): FakeTop {
	let top: FakeTop = {
		src: location.href,
		reloads: [],
		async reload(options = {}) {
			top.reloads.push(options);
			top.src = options.src ?? top.src;
			let controller = new AbortController();
			let response = await resolveFrame(top.src, {
				method: options.method,
				formData: options.body,
				encType: options.encType,
				signal: controller.signal,
			});
			if (!(response instanceof Response)) throw new TypeError("Expected a Response");
			if (PAGE.root) PAGE.root.innerHTML = await response.text();
			return controller.signal;
		},
	};
	let runtime = { frames: { top, get: () => undefined } } as unknown as NavigationRuntime;
	PAGE.navigation = startNavigation(runtime);
	return top;
}

/** Puts `html` in the page and answers its first element. */
function render(html: string): HTMLElement {
	if (!PAGE.root) throw new Error("No page root");
	PAGE.root.innerHTML = html;
	let element = PAGE.root.firstElementChild;
	if (!(element instanceof HTMLElement)) throw new Error("No element rendered");
	return element;
}

/** What `linkRequest` reads off a click dispatched on `element`; the click itself goes nowhere. */
function clickRequest(element: Element, init: MouseEventInit = {}): ReturnType<typeof linkRequest> {
	let seen: { request: ReturnType<typeof linkRequest> } = { request: null };
	let listener = (event: MouseEvent) => {
		seen.request = linkRequest(event);
		event.preventDefault();
	};
	window.addEventListener("click", listener);
	element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
	window.removeEventListener("click", listener);
	return seen.request;
}

/** Resolves once the page content contains `text`. */
async function contentShows(text: string): Promise<void> {
	await expect.poll(() => PAGE.root?.textContent ?? "").toContain(text);
}

describe("linkRequest", () => {
	test("takes a plain click on a same-app link", () => {
		let link = render('<a href="/notes/1" data-rmx-reset-scroll="false">One</a>');

		expect(clickRequest(link)).toEqual({
			href: new URL("/notes/1", location.href).href,
			method: "get",
			resetScroll: false,
		});
	});

	test("leaves modified clicks, downloads, other windows and opted-out links to the browser", () => {
		let plain = render('<a href="/notes/1">One</a>');

		expect(clickRequest(plain, { metaKey: true })).toBeNull();
		expect(clickRequest(plain, { button: 1 })).toBeNull();
		expect(clickRequest(render('<a href="/file.txt" download>File</a>'))).toBeNull();
		expect(clickRequest(render('<a href="/notes/1" target="_blank">One</a>'))).toBeNull();
		expect(clickRequest(render('<a href="/notes/1" data-rmx-document>One</a>'))).toBeNull();
		expect(clickRequest(render('<a href="https://example.com/">Out</a>'))).toBeNull();
		expect(clickRequest(render('<a href="#section">Down</a>'))).toBeNull();
	});
});

describe("formRequest", () => {
	test("puts a GET form's values in the URL", () => {
		let form = render('<form action="/search"><input name="q" value="milk tea"></form>');

		expect(formRequest(form as HTMLFormElement, null)).toEqual({
			href: new URL("/search?q=milk+tea", location.href).href,
			method: "get",
		});
	});

	test("honors the submitter's action, method and encoding", () => {
		let form = render(
			'<form action="/a"><input name="x" value="1"><button formaction="/b" formmethod="post" formenctype="multipart/form-data" name="go" value="yes">Go</button></form>',
		) as HTMLFormElement;
		let button = form.querySelector("button");
		let request = formRequest(form, button);

		expect(request?.href).toBe(new URL("/b", location.href).href);
		expect(request?.method).toBe("post");
		expect(request?.encType).toBe("multipart/form-data");
		expect([...(request?.body ?? [])]).toEqual([
			["x", "1"],
			["go", "yes"],
		]);
	});

	test("leaves dialog forms and other windows to the browser", () => {
		let dialog = render('<form method="dialog"></form>') as HTMLFormElement;
		let blank = render('<form action="/a" target="_blank"></form>') as HTMLFormElement;

		expect(formRequest(dialog, null)).toBeNull();
		expect(formRequest(blank, null)).toBeNull();
	});
});

describe("historyMode", () => {
	test("replaces for the current page, pushes elsewhere, and follows an explicit choice", () => {
		expect(historyMode({}, "app://local/a", "app://local/a#top")).toBe("replace");
		expect(historyMode({}, "app://local/b", "app://local/a")).toBe("push");
		expect(historyMode({ history: "push" }, "app://local/a", "app://local/a")).toBe("push");
	});
});

describe("startNavigation", () => {
	test("reloads the top frame for a link and pushes its URL", async () => {
		WORKER.use(http.get("/notes/1", () => HttpResponse.html("<p>Note one</p>")));
		let top = start();
		let link = render('<a href="/notes/1">One</a>');
		let length = history.length;
		link.click();
		await contentShows("Note one");

		await expect.poll(() => location.pathname).toBe("/notes/1");
		expect(history.length).toBe(length + 1);
		expect(top.reloads).toEqual([{ src: new URL("/notes/1", HOME).href }]);
		expect(top.src).toBe(new URL("/notes/1", HOME).href);
	});

	test("posts a form and shows the page its action redirected to", async () => {
		let body = "";
		WORKER.use(
			http.post("/notes", async ({ request }) => {
				body = await request.text();
				return HttpResponse.html("<p>Saved</p>", { headers: { [LOCATION_HEADER]: "/notes/7" } });
			}),
		);
		start();
		let form = render(
			'<form method="post" action="/notes"><input name="body" value="Hi"><button>Save</button></form>',
		);
		form.querySelector("button")?.click();
		await contentShows("Saved");

		await expect.poll(() => location.pathname).toBe("/notes/7");
		expect(body).toBe("body=Hi");
	});

	test("restores the scroll position on back", async () => {
		WORKER.use(
			http.get("/notes/2", () => HttpResponse.html("<p>Note two</p>")),
			http.get(new URL(HOME).pathname, () =>
				HttpResponse.html('<p style="height:5000px">Home</p>'),
			),
		);
		let top = start();
		let link = render('<a href="/notes/2">Two</a>');
		window.scrollTo(0, 400);
		link.click();
		await contentShows("Note two");
		expect(window.scrollY).toBe(0);
		history.back();
		await contentShows("Home");

		await expect.poll(() => window.scrollY).toBe(400);
		expect(top.reloads.at(-1)).toEqual({ src: HOME });
	});

	test("navigate() goes through the running navigation", async () => {
		WORKER.use(http.get("/notes/3", () => HttpResponse.html("<p>Note three</p>")));
		start();
		await navigate("/notes/3", { history: "replace" });

		expect(PAGE.root?.textContent).toBe("Note three");
		expect(location.pathname).toBe("/notes/3");
	});
});
