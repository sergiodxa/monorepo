/**
 * Holds Cairn's comment field to rich text: formatting from the toolbar and a picked mention
 * post as Markdown, and that Markdown draws as bold text and a chip linking to the person's
 * issues once it joins the feed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { MountedApp } from "~/app/test/spa-harness";

import { fieldMarkdown } from "~/app/test/rich-text";
import { mountApp } from "~/app/test/spa-harness";
import cairn from "~/resources/views/demo-apps/cairn";
import { href } from "~/resources/views/demo-apps/cairn/data";
import { IssueText } from "~/resources/views/demo-apps/cairn/issue-text";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let mounted: MountedApp | undefined;

afterEach(() => {
	mounted?.dispose();
	mounted = undefined;
});

describe("Cairn comments", () => {
	test("a comment written with the toolbar posts Markdown and renders formatted", async () => {
		await page.viewport(1280, 800);
		mounted = await mountApp(cairn, "cairn", "issue/WEB-140");
		let field = document.querySelector<HTMLElement>("#cairn-comment-WEB-140")!;
		await vi.waitFor(() => expect(field.contentEditable).toBe("true"));
		let form = field.closest("form")!;
		let bold = form.querySelector<HTMLButtonElement>('button[aria-label="Bold"]')!;

		await userEvent.click(field);
		await userEvent.click(bold);
		await userEvent.keyboard("Fixed");
		await userEvent.click(bold);
		await userEvent.keyboard(" cc @tom");
		await vi.waitFor(() =>
			expect(document.querySelector("[role=listbox]:popover-open")?.textContent).toContain(
				"Tomasz Wren",
			),
		);
		await userEvent.keyboard("{Enter}");

		let body = fieldMarkdown((form.elements.namedItem("body") as HTMLInputElement).value);
		expect(body).toBe("**Fixed** cc @tomasz \n");

		let posted: string[] = [];
		let controller = new AbortController();
		document.addEventListener(
			"submit",
			(event) => {
				let value = new FormData(event.target as HTMLFormElement).get("body");
				if (typeof value === "string") posted.push(fieldMarkdown(value));
			},
			{ capture: true, signal: controller.signal },
		);
		form.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
		controller.abort();
		expect(posted).toEqual([body]);

		let { container } = render(<IssueText text={body} team="web" />);
		expect(container.querySelector("strong")?.textContent).toBe("Fixed");
		let mention = container.querySelector<HTMLAnchorElement>("a[data-mention=tomasz]");
		expect(mention?.textContent).toBe("@Tomasz Wren");
		expect(mention?.getAttribute("href")).toBe(href("team/web?assignee=tomasz"));
		expect(getComputedStyle(container.querySelector("strong")!).fontWeight).toBe("700");
	}, 30_000);

	test("an empty comment is refused before it posts", async () => {
		await page.viewport(1280, 800);
		mounted = await mountApp(cairn, "cairn", "issue/WEB-140");
		let field = document.querySelector<HTMLElement>("#cairn-comment-WEB-140")!;
		await vi.waitFor(() => expect(field.contentEditable).toBe("true"));
		let requests = mounted.requests.length;
		field.closest("form")!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
		expect(mounted.requests).toHaveLength(requests);
		expect(document.activeElement).toBe(field);
	});
});
