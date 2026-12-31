/**
 * Lays the editor out in a real browser: the sidebar sits beside a measured writing column
 * when wide, becomes a full-screen sheet behind "Settings" at 375px, and nothing scrolls
 * the page sideways at 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Button } from "../components/button.js";
import { facing, rightToLeft } from "../test/direction.js";

import { EditorLayout } from "./editor-layout.js";

import "../theme.css";

/** What a test's editor holds; each field draws one part, and an unset one leaves it out. */
interface EditorOptions {
	title: RemixNode;
	back?: { href: string; label: string };
	status?: RemixNode;
	preview?: RemixNode;
	primary?: RemixNode;
	sidebar?: RemixNode;
	form?: string;
	children?: RemixNode;
}

/** Draws a post editor from a test's options. */
function Editor(handle: Handle<EditorOptions>) {
	return () => {
		let { title, back, status, preview, primary, sidebar, form, children } = handle.props;
		return (
			<EditorLayout form={form}>
				<EditorLayout.Bar>
					{back ? <EditorLayout.Back href={back.href} aria-label={back.label} /> : null}
					<EditorLayout.Title>{title}</EditorLayout.Title>
					<EditorLayout.Actions>
						{status}
						{sidebar ? <EditorLayout.SettingsToggle>Settings</EditorLayout.SettingsToggle> : null}
						{preview}
						{primary}
					</EditorLayout.Actions>
				</EditorLayout.Bar>
				<EditorLayout.Main>{children}</EditorLayout.Main>
				{sidebar ? (
					<EditorLayout.Sidebar>
						<EditorLayout.SidebarHeader closeLabel="Close settings">
							Post settings
						</EditorLayout.SidebarHeader>
						<EditorLayout.SidebarBody>{sidebar}</EditorLayout.SidebarBody>
					</EditorLayout.Sidebar>
				) : null}
			</EditorLayout>
		);
	};
}

/** Mounts a post editor filling the page and returns its root. */
function mount(): HTMLElement {
	let mounted = render(
		<Editor
			back={{ href: "/posts", label: "Posts" }}
			title="Designing a calmer editor for writers who publish every single day"
			status={<span>Saved</span>}
			preview={
				<Button variant="ghost" size="sm">
					Preview
				</Button>
			}
			primary={<Button size="sm">Publish</Button>}
			sidebar={<p>Status: Draft</p>}
		>
			<p>{"A quiet editor keeps the writing in front. ".repeat(40)}</p>
		</Editor>,
	);
	return mounted.container.querySelector<HTMLElement>('[data-slot="editor-layout"]')!;
}

/** The sidebar, the settings toggle and the writing column in `root`. */
function parts(root: HTMLElement) {
	return {
		sidebar: root.querySelector<HTMLElement>('[data-slot="editor-sidebar"]')!,
		toggle: root.querySelector<HTMLButtonElement>('[data-slot="editor-settings-toggle"]')!,
		main: root.querySelector<HTMLElement>('[data-slot="editor-main"] > div')!,
	};
}

beforeEach(() => {
	document.body.style.margin = "0";
});

afterEach(async () => {
	document.body.replaceChildren();
	document.body.removeAttribute("style");
	await page.viewport(1024, 768);
});

describe("EditorLayout", () => {
	test("puts a 280–320px sidebar beside a writing column held to its measure", async () => {
		await page.viewport(1280, 800);
		let { sidebar, toggle, main } = parts(mount());
		let side = sidebar.getBoundingClientRect();

		expect(side.width).toBeGreaterThanOrEqual(280);
		expect(side.width).toBeLessThanOrEqual(320);
		expect(side.left).toBeGreaterThanOrEqual(main.getBoundingClientRect().right);
		expect(main.getBoundingClientRect().width).toBeLessThanOrEqual(680 + 1);
		expect(toggle.getBoundingClientRect().width).toBe(0);
	});

	test("keeps the bar stuck to the top while the column scrolls", async () => {
		await page.viewport(1280, 400);
		let root = mount();
		let bar = root.querySelector<HTMLElement>('[data-slot="editor-bar"]')!;

		globalThis.scrollTo(0, 600);
		await new Promise((resolve) => requestAnimationFrame(resolve));

		expect(Math.round(bar.getBoundingClientRect().top)).toBe(0);
		globalThis.scrollTo(0, 0);
	});

	test("runs the sidebar's border the editor area's full height beside a long article", async () => {
		await page.viewport(1280, 800);
		document.documentElement.style.setProperty("--ui-color-neutral-200", "#e5e5e5");
		let mounted = render(
			<Editor title="A long article" sidebar={<p>Status: Draft</p>}>
				<p>{"A quiet editor keeps the writing in front. ".repeat(600)}</p>
			</Editor>,
		);
		let root = mounted.container;
		let sidebar = root.querySelector<HTMLElement>('[data-slot="editor-sidebar"]')!;
		let area = root.querySelector<HTMLElement>('[data-slot="editor-main"]')!;
		let edged = [sidebar, ...sidebar.querySelectorAll<HTMLElement>("*")].find(
			(element) => getComputedStyle(element).borderInlineStartWidth === "1px",
		)!;

		expect(area.getBoundingClientRect().height).toBeGreaterThan(3000);
		expect(
			Math.abs(edged.getBoundingClientRect().height - area.getBoundingClientRect().height),
		).toBeLessThanOrEqual(1);

		globalThis.scrollTo(0, 2000);
		await new Promise((resolve) => requestAnimationFrame(resolve));
		let status = sidebar.querySelector("p:not([id])")!.getBoundingClientRect();
		let bar = root.querySelector<HTMLElement>('[data-slot="editor-bar"]')!.getBoundingClientRect();

		expect(status.top).toBeGreaterThanOrEqual(bar.bottom);
		expect(status.bottom).toBeLessThanOrEqual(800);
		globalThis.scrollTo(0, 0);
		document.documentElement.style.removeProperty("--ui-color-neutral-200");
	});

	test("hides the sidebar behind Settings at 375px and opens it as a full-screen sheet", async () => {
		await page.viewport(375, 812);
		let { sidebar, toggle } = parts(mount());

		expect(sidebar.getBoundingClientRect().height).toBe(0);
		expect(toggle.getBoundingClientRect().width).toBeGreaterThan(0);

		await userEvent.click(toggle);

		expect(sidebar.matches(":popover-open")).toBe(true);
		let sheet = sidebar.getBoundingClientRect();
		expect(sheet.left).toBe(0);
		expect(sheet.top).toBe(0);
		expect(sheet.width).toBe(375);
		expect(sheet.height).toBe(812);

		await userEvent.click(
			sidebar.querySelector<HTMLButtonElement>('[aria-label="Close settings"]')!,
		);
		expect(sidebar.matches(":popover-open")).toBe(false);
	});

	test("names the sidebar by its heading", async () => {
		await page.viewport(375, 812);
		let { sidebar } = parts(mount());

		expect(document.getElementById(sidebar.getAttribute("aria-labelledby")!)?.textContent).toBe(
			"Post settings",
		);
	});

	test("without a sidebar the writing column takes the full width", async () => {
		await page.viewport(1280, 800);
		let mounted = render(
			<EditorLayout>
				<EditorLayout.Main>Body</EditorLayout.Main>
			</EditorLayout>,
		);
		let main = mounted.container.querySelector('[data-slot="editor-main"]')!;
		expect(Math.round(main.getBoundingClientRect().width)).toBe(1280);
		expect(mounted.container.querySelector('[data-slot="editor-bar"]')).toBeNull();
	});

	test("never scrolls the page sideways at 320px", async () => {
		await page.viewport(320, 640);
		mount();

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
	});

	test("⌘S submits the document's form while the body is focused", async () => {
		let mounted = render(
			<Editor
				title="Draft"
				form="post-form"
				primary={
					<Button type="submit" form="post-form" size="sm">
						Publish
					</Button>
				}
			>
				<form id="post-form" method="post" action="/posts/1">
					<textarea name="body" aria-label="Body" />
				</form>
				<form method="post" action="/posts/1/comments">
					<input name="comment" aria-label="Comment" />
				</form>
			</Editor>,
		);
		let counts = { post: 0, comment: 0 };
		for (let form of mounted.container.querySelectorAll("form")) {
			form.addEventListener("submit", (event) => {
				event.preventDefault();
				counts[form.id === "post-form" ? "post" : "comment"]++;
			});
		}
		await new Promise((resolve) => requestAnimationFrame(resolve));

		mounted.container.querySelector("textarea")!.focus();
		await userEvent.keyboard("{Meta>}s{/Meta}");
		expect(counts).toEqual({ post: 1, comment: 0 });

		mounted.container.querySelector("input")!.focus();
		await userEvent.keyboard("{Meta>}s{/Meta}");
		expect(counts).toEqual({ post: 1, comment: 0 });
		mounted.cleanup();
	});
});

describe("EditorLayout right to left", () => {
	test("points the back link's arrow right", () => {
		rightToLeft();
		let arrow = mount().querySelector('[data-slot="editor-back"] svg')!;

		expect(facing(arrow, "left")).toBe("right");
	});
});
