/**
 * Drives Inkwell's body editor in a real browser: the toolbar's buttons format the selection
 * and reflect the formatting at the caret, and the link popover links the words the writer
 * selected before it opened, so every change lands in the `body` field the form submits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { fieldMarkdown } from "~/app/test/rich-text";
import { BodyEditor } from "~/resources/views/demo-apps/inkwell/body-editor";
import { markdownDocumentJSON } from "~/resources/views/demo-apps/rich-text-markdown";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts the editor on `markdown` inside a form, the way the post editor does. */
async function mount(markdown: string) {
	let form = document.createElement("form");
	document.body.appendChild(form);
	mounted = render(
		<BodyEditor
			name="body"
			aria-label="Body"
			placeholder="Start writing…"
			document={markdownDocumentJSON(markdown)}
		/>,
		{ container: form },
	);
	await vi.waitFor(() => expect(form.querySelector("[contenteditable=true]")).not.toBeNull());
	let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
	return {
		root,
		body: () => fieldMarkdown((form.elements.namedItem("body") as HTMLInputElement).value),
		button: (label: string) =>
			form.querySelector<HTMLButtonElement>(`[role=toolbar] [aria-label="${label}"]`)!,
	};
}

/** Selects `words` in the editor's first paragraph and lets the editor read the selection. */
async function select(root: HTMLElement, words: string): Promise<void> {
	let text = (root.querySelector("[data-textblock]") as HTMLElement).firstChild as Text;
	let start = text.data.indexOf(words);
	root.focus();
	getSelection()?.setBaseAndExtent(text, start, text, start + words.length);
	await new Promise((resolve) => setTimeout(resolve));
}

describe("BodyEditor", () => {
	test("bolds the selection and shows Bold pressed where the caret sits", async () => {
		let { root, body, button } = await mount("Slow reading lingers.");
		await select(root, "reading");
		await userEvent.click(button("Bold"));
		expect(body()).toBe("Slow **reading** lingers.\n");
		expect(button("Bold").getAttribute("aria-pressed")).toBe("true");
	});

	test("turns the paragraph at the caret into a heading and back", async () => {
		let { root, body, button } = await mount("Slow reading");
		await select(root, "Slow");
		await userEvent.click(button("Heading"));
		expect(body()).toBe("## Slow reading\n");
		await userEvent.click(button("Heading"));
		expect(body()).toBe("Slow reading\n");
	});

	test("links the words selected before the link popover opened", async () => {
		let { root, body, button } = await mount("On a winter train.");
		await select(root, "winter train");
		await userEvent.click(button("Link"));
		let field = document.querySelector<HTMLInputElement>('input[aria-label="Link address"]')!;
		await vi.waitFor(() => expect(document.activeElement).toBe(field));
		await userEvent.keyboard("https://example.com/train{Enter}");
		expect(body()).toBe("On a [winter train](https://example.com/train).\n");
	});

	test("undoes the last format from the toolbar", async () => {
		let { root, body, button } = await mount("Slow reading");
		await select(root, "Slow");
		await userEvent.click(button("Italic"));
		await userEvent.click(button("Undo"));
		expect(body()).toBe("Slow reading\n");
	});
});
