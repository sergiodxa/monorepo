/**
 * Tests the browsing UI's islands in a real browser: the filter over the list, the iframe that
 * is replaced with its story, and the line that says what a story was stopped from doing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, expect, test } from "vitest";

import type { StoppedNavigation } from "../browser/message.js";

import { GridField } from "./grid-field.js";
import { Sidebar } from "./sidebar.js";
import { StoppedNavigationBar } from "./stopped-navigation.js";
import { StoryFrame } from "./story-frame.js";
import { readView, viewHref } from "./view.js";

const FILES = [
	{ id: "views/list", failed: false, stories: ["empty", "full"] },
	{ id: "views/broken", failed: true, stories: [] },
	{ id: "components/avatar", failed: false, stories: ["initials"] },
];

/** Removes every island the test mounted. */
let cleanups: Array<() => void> = [];

afterEach(() => {
	for (let cleanup of cleanups.splice(0)) cleanup();
});

/** Mounts `node` and hands back what drives it. */
function mount(node: RemixNode) {
	let mounted = render(node);
	cleanups.push(mounted.cleanup);
	return mounted;
}

/** Sends what a story's page sends, from this window since the test itself runs in an iframe. */
function report(navigation: StoppedNavigation) {
	window.postMessage({ type: "sdxc-stories:stopped-navigation", navigation }, "*");
}

/** The text of every link in the list, without its count. */
function links(container: HTMLElement): string[] {
	return Array.from(container.querySelectorAll("a"), (link) => link.firstChild?.textContent ?? "");
}

test("lists files by folder and the open file's stories", () => {
	let { container } = mount(<Sidebar files={FILES} view={{ story: "views/list/full" }} />);
	expect(Array.from(container.querySelectorAll("h2"), (h) => h.textContent)).toEqual([
		"views",
		"components",
	]);
	expect(links(container)).toEqual(["list", "empty", "full", "broken", "avatar"]);
	expect(container.querySelector('[aria-current="page"]')?.textContent).toBe("full");
});

test("filters by path and by story, showing what matched", async () => {
	let { container, act } = mount(<Sidebar files={FILES} view={{ width: "md" }} />);
	let field = container.querySelector("input")!;

	async function filter(text: string) {
		await act(() => {
			field.value = text;
			field.dispatchEvent(new Event("input", { bubbles: true }));
		});
	}

	await filter("list em");
	expect(links(container)).toEqual(["list", "empty"]);
	expect(container.querySelector("a")?.getAttribute("href")).toBe(
		"/?width=md&story=views/list/empty",
	);
	await filter("nothing");
	expect(container.textContent).toContain("No story matches");
	await filter("");
	expect(links(container)).toEqual(["list", "broken", "avatar"]);
});

test("replaces the iframe with its story and keeps it through a new width", async () => {
	let { root, container, act } = mount(<StoryFrame story="a/one" />);
	let first = container.querySelector("iframe")!;

	await act(() => root.render(<StoryFrame story="a/one" width={390} scheme="dark" />));
	expect(container.querySelector("iframe")).toBe(first);
	expect(getComputedStyle(first)).toMatchObject({ width: "390px", colorScheme: "dark" });

	await act(() => root.render(<StoryFrame story="a/two" />));
	expect(container.querySelector("iframe")).not.toBe(first);
	expect(container.querySelector("iframe")?.getAttribute("src")).toBe("/stories/a/two");
});

test("draws the grid over the story, which keeps its page and its clicks", async () => {
	let { root, container, act } = mount(<StoryFrame story="a/one" />);
	let frame = container.querySelector("iframe")!;
	expect(container.querySelector("[data-grid]")).toBeNull();

	await act(() => root.render(<StoryFrame story="a/one" grid={8} />));
	expect(container.querySelector("iframe")).toBe(frame);
	let grid = container.querySelector("[data-grid]")!;
	expect(getComputedStyle(grid).backgroundSize).toContain("8px 8px");
	expect(getComputedStyle(grid).pointerEvents).toBe("none");
	expect(grid.getBoundingClientRect()).toEqual(frame.getBoundingClientRect());

	await act(() => root.render(<StoryFrame story="a/one" />));
	expect(container.querySelector("[data-grid]")).toBeNull();
});

test("opens the same view with the grid typed, or without one when emptied", () => {
	let { container } = mount(
		<GridField view={{ story: "views/list/empty", dir: "rtl", grid: 8 }} />,
	);
	let sent: string[] = [];
	container.addEventListener("submit", (event) => {
		event.preventDefault();
		let fields = new FormData(event.target as HTMLFormElement);
		sent.push(viewHref(readView(new URLSearchParams([...fields] as [string, string][]), [], {})));
	});
	let field = container.querySelector<HTMLInputElement>('input[name="grid"]')!;
	expect(field.value).toBe("8");
	for (let size of ["12", ""]) {
		field.value = size;
		field.dispatchEvent(new Event("change", { bubbles: true }));
	}
	expect(sent).toEqual([
		"/?story=views/list/empty&dir=rtl&grid=12",
		"/?story=views/list/empty&dir=rtl",
	]);
});

test("covers a new story with the last one's background until it loads", async () => {
	let { root, container, act } = mount(<StoryFrame story="a/one" scheme="dark" />);
	let cover = () => container.querySelector("[data-cover]");
	expect(cover()).not.toBeNull();
	expect(getComputedStyle(container.querySelector("iframe")!).opacity).toBe("1");
	await expect.poll(cover).toBeNull();

	let page = container.querySelector("iframe")!.contentDocument!;
	page.documentElement.style.background = "rgb(1, 2, 3)";
	await act(() => root.render(<StoryFrame story="a/two" scheme="dark" />));

	expect(getComputedStyle(cover()!).backgroundColor).toBe("rgb(1, 2, 3)");
	await expect.poll(cover).toBeNull();
});

test("uncovers a story whose load event never comes", async () => {
	let stopLoad = (event: Event) => event.stopImmediatePropagation();
	document.addEventListener("load", stopLoad, true);
	cleanups.push(() => document.removeEventListener("load", stopLoad, true));

	let { root, container, act } = mount(<StoryFrame story="a/one" />);
	await act(() => root.render(<StoryFrame story="a/two" />));
	let visibility = () => getComputedStyle(container.querySelector("[data-cover]")!).visibility;
	expect(visibility()).toBe("visible");
	await expect.poll(visibility, { timeout: 3000 }).toBe("hidden");
});

test("says what was stopped, on one line, until the story changes", async () => {
	let { root, container, act } = mount(<StoppedNavigationBar story="a/one" />);
	expect(container.textContent).toBe("");

	report({
		method: "POST",
		url: "",
		fields: [
			["name", "Ada"],
			["note", ""],
		],
	});
	await expect
		.poll(() => container.querySelector("summary")?.textContent)
		.toContain("Form not sent POST this page · 2 fields");
	expect(container.querySelector("details")?.open).toBe(false);
	expect(container.querySelector("table")?.textContent).toBe("nameAdanoteempty");

	report({ method: "GET", url: "/invoices", fields: [] });
	await expect.poll(() => container.textContent).toContain("Link not followed GET /invoices");

	await act(() => root.render(<StoppedNavigationBar story="a/two" />));
	expect(container.textContent).toBe("");
});
