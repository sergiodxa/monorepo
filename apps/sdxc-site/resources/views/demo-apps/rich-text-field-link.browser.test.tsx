/**
 * Drives the shared rich-text field's link popover in a real browser: the text selected before
 * the Link button is pressed is the text that gets linked, whether the address is applied with
 * Enter or the Apply button, and whether the selection came from the keyboard or the mouse.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { fieldMarkdown } from "~/app/test/rich-text";
import { RichTextField } from "~/resources/views/demo-apps/rich-text-field";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a field with its toolbar in a form, and reads back what the form would post. */
async function mount() {
	let form = document.createElement("form");
	document.body.appendChild(form);
	mounted = render(<RichTextField id="field" name="text" aria-label="Reply" toolbar />, {
		container: form,
	});
	await vi.waitFor(() => expect(form.querySelector("[contenteditable=true]")).not.toBeNull());
	let editor = document.getElementById("field") as HTMLElement;
	let button = (label: string) => form.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
	return {
		editor,
		link: () => button("Link"),
		address: () => form.querySelector<HTMLInputElement>('[aria-label="Link address"]')!,
		apply: () => [...form.querySelectorAll("button")].find((node) => node.textContent === "Apply")!,
		value: () => fieldMarkdown((form.elements.namedItem("text") as HTMLInputElement).value),
	};
}

/** Selects the editor's first text node from `start` to `end`, as a drag across it does. */
function selectText(editor: HTMLElement, start: number, end: number): void {
	let walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
	let node = walker.nextNode()!;
	let range = document.createRange();
	range.setStart(node, start);
	range.setEnd(node, end);
	getSelection()?.removeAllRanges();
	getSelection()?.addRange(range);
}

describe("RichTextField's link popover", () => {
	test("links the keyboard selection to the address applied with Enter", async () => {
		let field = await mount();
		await userEvent.click(field.editor);
		await userEvent.keyboard("see notes");
		await userEvent.keyboard(
			"{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}",
		);

		await userEvent.click(field.link());
		await vi.waitFor(() => expect(document.activeElement).toBe(field.address()));
		await userEvent.keyboard("https://example.com/notes{Enter}");

		expect(field.value()).toBe("see [notes](https://example.com/notes)\n");
	});

	test("links a mouse selection to the address applied with the Apply button", async () => {
		let field = await mount();
		await userEvent.click(field.editor);
		await userEvent.keyboard("see notes");
		selectText(field.editor, 4, 9);

		await userEvent.click(field.link());
		await vi.waitFor(() => expect(document.activeElement).toBe(field.address()));
		await userEvent.click(field.address());
		await userEvent.keyboard("https://example.com/notes");
		await userEvent.click(field.apply());

		expect(field.value()).toBe("see [notes](https://example.com/notes)\n");
	});
});
