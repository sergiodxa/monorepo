/**
 * Tests a note's content field in a real browser: it opens in the rich-text editor on the
 * server's document, and the count of X's limit follows what is typed into it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { parse } from "remix/data-schema";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { DOCUMENT_BODY } from "~/app/http/validators/cms/body";
import { editorDocument } from "~/app/services/editor-document";
import { shortBudget } from "~/app/services/share";
import { ShortField } from "~/resources/components/short-field";

/** The field the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a note's field on `markdown` inside a form, with or without the parsed document. */
function mount(markdown: string, parsed = true): RenderResult {
	mounted = render(
		<form>
			<ShortField
				id="content"
				kind="note"
				content={markdown}
				document={parsed ? editorDocument(markdown) : null}
				label="Note"
				placeholder="Write a note…"
				error=""
			/>
		</form>,
	);
	return mounted;
}

/** @returns The count under the field */
function count(result: RenderResult): string {
	return result.$("#content-count")?.textContent ?? "";
}

describe("ShortField", () => {
	test("recounts X's limit as the note is typed in the editor", async () => {
		let result = mount("Hello");
		let budget = shortBudget("note");
		expect(count(result)).toContain(`${String(budget - 5)} of ${String(budget)}`);

		let editable = result.$('[contenteditable="true"]');
		if (!(editable instanceof HTMLElement)) throw new Error("The editor did not mount");
		await userEvent.click(editable);
		await userEvent.keyboard("{End} world");

		expect(count(result)).toContain(`${String(budget - 11)} of ${String(budget)}`);
		let form = result.$("form");
		if (!(form instanceof HTMLFormElement)) throw new Error("The field has no form");
		expect(parse(DOCUMENT_BODY, new FormData(form).get("content_document"))).toBe("Hello world\n");
	});

	test("weighs a link in the document as X does, by its address", () => {
		let result = mount("See [the docs](https://example.com/a/very/long/path/to/the/docs).");
		let budget = shortBudget("note");
		expect(count(result)).toContain(`${String(budget - 28)} of ${String(budget)}`);
	});

	test("keeps the Markdown textarea when the server sends no document", () => {
		let result = mount("Hello", false);

		expect(result.$("textarea")).toBeInstanceOf(HTMLTextAreaElement);
		expect(result.$('[contenteditable="true"]')).toBeNull();
	});
});
