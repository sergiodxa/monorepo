/**
 * Drives the demos' shared rich-text field in a real browser: Enter submits the Markdown and
 * empties the field, an open suggestion menu takes Enter before the send does, an empty
 * required field refuses the submit, and an emoji grid's pick lands at the caret.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { RichTextFieldProps } from "~/resources/views/demo-apps/rich-text-field";

import { RichTextField, RichTextInsertEvent } from "~/resources/views/demo-apps/rich-text-field";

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
	await vi.waitFor(() => expect(form.querySelector("[contenteditable=true]")).not.toBeNull());
	let sent: string[] = [];
	let refused = 0;
	form.addEventListener("submit", (event) => {
		if (event.defaultPrevented) {
			refused += 1;
			return;
		}
		event.preventDefault();
		let text = new FormData(form).get("text");
		if (typeof text === "string") sent.push(text);
	});
	let editor = document.getElementById("field") as HTMLElement;
	return {
		form,
		editor,
		sent,
		refused: () => refused,
		value: () => (form.elements.namedItem("text") as HTMLInputElement).value,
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

	test("an empty required field refuses the submit and keeps focus", async () => {
		let { form, editor, sent, refused } = await mount({ required: true });
		form.requestSubmit();
		expect(sent).toEqual([]);
		expect(refused()).toBe(1);
		expect(document.activeElement).toBe(editor);
	});

	test("writes an inserted emoji at the caret", async () => {
		let { editor, value } = await mount({ defaultValue: "Nice" });
		await userEvent.click(editor);
		await userEvent.keyboard("{End} ");
		editor.dispatchEvent(new RichTextInsertEvent("🎉"));
		expect(value()).toBe("Nice 🎉\n");
	});
});
