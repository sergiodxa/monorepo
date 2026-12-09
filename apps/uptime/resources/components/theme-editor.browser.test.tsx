/**
 * Drives the theme editor's islands together in a real browser: a typing pause checks the
 * draft and files each problem under its file, a problem jumps the caret to its line, the
 * preview renders into its frame, and the font size and unsaved-edits guard follow the author.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { CodeEditor } from "@sdxc/ui/app/code-editor";
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { render } from "remix/component/test";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { ThemeEditorBehavior } from "./theme-editor-behavior";
import { ThemeProblemCount, ThemeProblemList } from "./theme-problems";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/** Where the editor posts its draft to be checked. */
const CHECK_URL = "/actions/acme/check-status-page-theme";

/** Where the editor posts its draft to be previewed. */
const PREVIEW_URL = "/actions/acme/preview-status-page-theme";

/** The problems the check endpoint answers, swapped by each test. */
let problems: Array<{
	template: string | null;
	message: string;
	line: number | null;
	column: number | null;
}> = [];

/** A posted field's text, empty when the field is missing or a file. */
function field(form: FormData, name: string): string {
	let value = form.get(name);
	return typeof value === "string" ? value : "";
}

/** Every draft the endpoints received, oldest first. */
let posted: Array<{ url: string; layout: string }> = [];

let worker = setupWorker(
	http.post(`*${CHECK_URL}`, async ({ request }) => {
		let form = await request.formData();
		posted.push({ url: CHECK_URL, layout: field(form, "layout") });
		return HttpResponse.json({ problems });
	}),
	http.post(`*${PREVIEW_URL}`, async ({ request }) => {
		let form = await request.formData();
		posted.push({ url: PREVIEW_URL, layout: field(form, "layout") });
		return HttpResponse.html(`<!doctype html><h1>${field(form, "layout")}</h1>`);
	}),
);

/** Every editor mounted by the running test. */
let mounted: RenderResult[] = [];

beforeAll(() => worker.start({ onUnhandledRequest: "error", quiet: true }));

afterEach(() => {
	for (let result of mounted.splice(0)) result.cleanup();
	document.body.replaceChildren();
	problems = [];
	posted = [];
});

afterAll(() => worker.stop());

/** The editor as the page lays it out: a layout and one partial, each with its problems. */
function mountEditor(view: "editor" | "preview" = "editor") {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted.push(
		render(
			<div>
				<form id="theme-editor" action="/actions/acme/save" method="post">
					<input
						type="radio"
						name="editor_view"
						value="editor"
						defaultChecked={view === "editor"}
					/>
					<input
						type="radio"
						name="editor_view"
						value="preview"
						defaultChecked={view === "preview"}
					/>
					<ThemeProblemCount fileKey="partial-0" count={0} label="Problems: {count}" />
					<ThemeProblemList
						fileKey="layout"
						editorId="source-layout"
						problems={[]}
						positionLabel="Line {line}, column {column}: {message}"
					/>
					<CodeEditor
						id="source-layout"
						name="layout"
						language="liquid"
						defaultValue={"<main>\n  {{ page.name }}\n</main>"}
					/>
					<input type="text" name="partial_name" data-file-key="partial-0" defaultValue="card" />
					<ThemeProblemList
						fileKey="partial-0"
						editorId="source-partial-0"
						problems={[]}
						positionLabel="Line {line}, column {column}: {message}"
					/>
					<CodeEditor id="source-partial-0" name="partial_source" language="liquid" />
					<button type="submit" id="refresh" formtarget="preview">
						Refresh
					</button>
					<button type="submit" id="save">
						Save
					</button>
				</form>
				<input id="font-size" type="number" min={12} max={20} step={1} defaultValue="15" />
				<iframe name="preview" title="Preview" />
				<ThemeEditorBehavior
					formId="theme-editor"
					checkUrl={CHECK_URL}
					previewUrl={PREVIEW_URL}
					frameName="preview"
					fontInputId="font-size"
					fontCookie="theme-font"
					fontCookiePath="/"
				/>
			</div>,
			{ container: host },
		),
	);
	return {
		form: host.querySelector<HTMLFormElement>("#theme-editor")!,
		layout: host.querySelector<HTMLTextAreaElement>("#source-layout")!,
		frame: host.querySelector<HTMLIFrameElement>("iframe")!,
	};
}

describe("theme editor", () => {
	test("files each checked problem under its file and clears it once fixed", async () => {
		let { layout } = mountEditor();
		problems = [
			{ template: "layout", message: "Unknown filter", line: 2, column: 6 },
			{ template: "card", message: "Unclosed tag", line: 1, column: 1 },
		];

		await userEvent.type(layout, "x");

		await vi.waitFor(() => {
			expect(document.body.textContent).toContain("Line 2, column 6: Unknown filter");
			expect(document.body.textContent).toContain("Line 1, column 1: Unclosed tag");
		});
		expect(document.querySelector('[aria-label="Problems: 1"]')).not.toBeNull();

		problems = [];
		await userEvent.type(layout, "y");

		await vi.waitFor(() => {
			expect(document.body.textContent).not.toContain("Unknown filter");
		});
		expect(document.querySelector('[aria-label^="Problems:"]')).toBeNull();
	});

	test("moves the caret to a problem's line and column", async () => {
		let { layout } = mountEditor();
		problems = [{ template: "layout", message: "Unknown filter", line: 2, column: 6 }];
		await userEvent.type(layout, " ");
		let problem = await vi.waitFor(() => {
			let button = document.querySelector<HTMLButtonElement>('button[value="2:6"]');
			expect(button).not.toBeNull();
			return button!;
		});
		layout.blur();

		problem.click();

		await vi.waitFor(() => expect(document.activeElement).toBe(layout));
		let lineStart = layout.value.indexOf("\n") + 1;
		expect(layout.selectionStart).toBe(lineStart + 5);
	});

	test("renders the draft into the preview frame while the preview shows", async () => {
		let { form, layout, frame } = mountEditor("preview");
		await vi.waitFor(() => expect(frame.srcdoc).toContain("<main>"));

		await userEvent.type(layout, "!");

		await vi.waitFor(() => expect(frame.srcdoc).toContain("!<main>"));
		posted = [];
		form.requestSubmit(form.querySelector<HTMLButtonElement>("#refresh")!);
		await vi.waitFor(() => expect(posted.map((entry) => entry.url)).toEqual([PREVIEW_URL]));
	});

	test("posts nothing to the preview while the editor alone shows", async () => {
		let { layout } = mountEditor();

		await userEvent.type(layout, "!");

		await vi.waitFor(() => expect(posted.length).toBeGreaterThan(0));
		expect(posted.map((entry) => entry.url)).toEqual([CHECK_URL]);
	});

	test("applies the chosen font size and keeps it in a cookie the server reads", async () => {
		let { form } = mountEditor();
		let input = document.getElementById("font-size")!;

		await userEvent.fill(input, "18");

		expect(form.dataset.fontSize).toBe("18");
		expect(form.style.getPropertyValue("--ui-code-editor-font-size")).toBe("18px");
		expect(document.cookie).toContain(`theme-font=${btoa("18")}`);
		document.cookie = "theme-font=; Path=/; Max-Age=0";
	});

	test("ignores a font size outside the range until it is valid again", async () => {
		let { form } = mountEditor();
		let input = document.getElementById("font-size")!;

		await userEvent.fill(input, "40");
		expect(form.dataset.fontSize).toBeUndefined();

		await userEvent.fill(input, "13");
		expect(form.dataset.fontSize).toBe("13");
		document.cookie = "theme-font=; Path=/; Max-Age=0";
	});

	test("asks before leaving with unsaved edits, and lets a save leave", async () => {
		let { form, layout } = mountEditor();

		/** Whether leaving the page now would ask first. */
		function asks() {
			let event = new Event("beforeunload", { cancelable: true });
			window.dispatchEvent(event);
			return event.defaultPrevented;
		}

		expect(asks()).toBe(false);
		await userEvent.type(layout, "x");
		expect(asks()).toBe(true);

		form.addEventListener("submit", (event) => event.preventDefault());
		form.requestSubmit(form.querySelector<HTMLButtonElement>("#save")!);
		expect(asks()).toBe(false);
	});
});
