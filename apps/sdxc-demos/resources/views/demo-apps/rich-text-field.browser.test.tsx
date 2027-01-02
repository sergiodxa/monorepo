/**
 * Drives the demos' shared rich-text field in a real browser: Enter sends, an open menu takes
 * Enter first, an empty required field refuses the submit unless the submitter skips
 * validation, an emoji pick lands at the caret, a mention is a pill, a shortcode becomes its
 * emoji, a disabled field posts nothing, links read as links, and references highlight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { RichTextFieldProps } from "~/resources/views/demo-apps/rich-text-field";

import { fieldMarkdown } from "~/app/test/rich-text";
import { RichTextField, RichTextInsertEvent } from "~/resources/views/demo-apps/rich-text-field";
import { markdownDocumentJSON } from "~/resources/views/demo-apps/rich-text-markdown";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/**
 * Mounts the field in a form whose submit a script takes over, as a single-page app does,
 * recording the `text` each submit carried.
 */
async function mount(props: Partial<RichTextFieldProps> = {}) {
	let form = document.createElement("form");
	document.body.appendChild(form);
	mounted = render(
		<RichTextField id="field" name="text" aria-label="Message" variant="composer" {...props} />,
		{ container: form },
	);
	await vi.waitFor(() => expect(form.querySelector("[contenteditable]")).not.toBeNull());
	let sent: string[] = [];
	let refused = 0;
	form.addEventListener("submit", (event) => {
		if (event.defaultPrevented) {
			refused += 1;
			return;
		}
		event.preventDefault();
		let text = new FormData(form).get("text");
		if (typeof text === "string") sent.push(fieldMarkdown(text));
	});
	let editor = document.getElementById("field") as HTMLElement;
	return {
		form,
		editor,
		sent,
		refused: () => refused,
		value: () => fieldMarkdown((form.elements.namedItem("text") as HTMLInputElement).value),
	};
}

describe("RichTextField", () => {
	test("Enter submits the Markdown and empties the field once the submit was read", async () => {
		let { editor, sent, value } = await mount({ send: true });
		await userEvent.click(editor);
		await userEvent.keyboard("Ship it");
		await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
		await userEvent.keyboard("today{Enter}");
		expect(sent).toEqual(["Ship it\n\ntoday\n"]);
		await vi.waitFor(() => expect(value()).toBe(""));
		expect(editor.textContent).toBe("");
	});

	test("Enter in a field of only spaces sends nothing, and a required one refuses", async () => {
		let { form, editor, sent, refused } = await mount({ send: true, required: true });
		await userEvent.click(editor);
		await userEvent.keyboard("   ");
		await userEvent.keyboard("{Enter}");
		expect(sent).toEqual([]);
		form.requestSubmit();
		expect(sent).toEqual([]);
		expect(refused()).toBe(1);
	});

	test("an open suggestion menu takes Enter, and the next Enter sends", async () => {
		let { editor, sent, value } = await mount({
			send: true,
			mentions: [{ handle: "mira", name: "Mira Okafor", detail: "Design lead" }],
		});
		await userEvent.click(editor);
		await userEvent.keyboard("cc @mi");
		await vi.waitFor(() =>
			expect(document.querySelector("[role=listbox]:popover-open [role=option]")).not.toBeNull(),
		);
		await userEvent.keyboard("{Enter}");
		expect(sent).toEqual([]);
		expect(value()).toBe("cc @mira \n");
		await userEvent.keyboard("{Enter}");
		expect(sent).toEqual(["cc @mira \n"]);
	});

	test("draws a picked mention as a pill that Backspace removes whole", async () => {
		let { editor, value } = await mount({
			mentions: [{ handle: "mira", name: "Mira Okafor" }],
		});
		await userEvent.click(editor);
		await userEvent.keyboard("cc @mi");
		await vi.waitFor(() =>
			expect(document.querySelector("[role=listbox]:popover-open [role=option]")).not.toBeNull(),
		);
		await userEvent.keyboard("{Enter}");
		let pill = editor.querySelector("[data-island=mention] [data-mention=mira]");
		expect(pill?.textContent).toBe("@Mira Okafor");
		await userEvent.keyboard("{Backspace}{Backspace}");
		expect(editor.querySelector("[data-island=mention]")).toBeNull();
		expect(value()).toBe("cc \n");
	});

	test("turns a typed :shortcode: into its emoji", async () => {
		let { editor, value } = await mount({ emoji: "unicode" });
		await userEvent.click(editor);
		await userEvent.keyboard("ship it :tada:");
		expect(value()).toBe("ship it 🎉\n");
	});

	test("a disabled field refuses typing and posts nothing", async () => {
		let { form, editor } = await mount({ disabled: true, toolbar: true });
		expect(editor.getAttribute("aria-disabled")).toBe("true");
		expect(editor.getAttribute("contenteditable")).toBe("false");
		expect(new FormData(form).has("text")).toBe(false);
		expect(form.querySelector<HTMLButtonElement>('[aria-label="Bold"]')?.disabled).toBe(true);
	});

	test("an empty required field refuses the submit and keeps focus", async () => {
		let { form, editor, sent, refused } = await mount({ required: true });
		form.requestSubmit();
		expect(sent).toEqual([]);
		expect(refused()).toBe(1);
		expect(document.activeElement).toBe(editor);
	});

	test("a submitter that skips validation submits an empty required field", async () => {
		let { form, sent, refused } = await mount({ required: true });
		let close = document.createElement("button");
		close.formNoValidate = true;
		form.appendChild(close);
		form.requestSubmit(close);
		expect(refused()).toBe(0);
		expect(sent).toEqual([""]);
	});

	test("writes an inserted emoji at the caret", async () => {
		let { editor, value } = await mount({ defaultDocument: markdownDocumentJSON("Nice") });
		await userEvent.click(editor);
		await userEvent.keyboard("{End} ");
		editor.dispatchEvent(new RichTextInsertEvent("🎉"));
		expect(value()).toBe("Nice 🎉\n");
	});

	test("draws a link inside the text as a link while it is edited", async () => {
		let { editor } = await mount({
			defaultDocument: markdownDocumentJSON("See [the PR](https://example.com/pr/42)."),
		});
		let link = editor.querySelector("a[href]")!;

		expect(getComputedStyle(link).textDecorationLine).toBe("underline");
		expect(getComputedStyle(link).color).not.toBe(getComputedStyle(editor).color);
	});

	test("highlights references, unknown ones apart, and completes `#` as plain text", async () => {
		let { editor, value } = await mount({
			mentions: [{ handle: "mara", name: "Mara Okafor" }],
			references: {
				repository: "sdxc/delta",
				items: [{ number: 57, title: "Line links scroll under the header" }],
			},
		});
		await userEvent.click(editor);
		await userEvent.keyboard("Fixes #9999 for @mara and @nobody, see #5");
		await vi.waitFor(() =>
			expect(document.querySelector("[role=listbox]:popover-open")?.textContent).toContain(
				"Line links scroll under the header",
			),
		);
		await userEvent.keyboard("{Enter}");
		expect(value()).toBe("Fixes #9999 for @mara and @nobody, see #57 \n");
		await expect.poll(() => highlighted("reference-unknown")).toEqual(["#9999", "@nobody"]);
		expect(highlighted("reference")).toEqual(["@mara", "#57"]);
	});
});

/** The text of every range drawn with the `name` highlight, in document order. */
function highlighted(name: string): string[] {
	return [...(CSS.highlights.get(name) ?? [])].map((range) => (range as Range).toString());
}
