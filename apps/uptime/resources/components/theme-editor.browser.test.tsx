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

import type { ThemeEditorSettings } from "~/app/services/theme-editor-settings";

import { DEFAULT_THEME_EDITOR_SETTINGS } from "~/app/services/theme-editor-settings";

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

/** The settings the editor stored in its cookie, or `null` before it stored any. */
function storedSettings(): ThemeEditorSettings | null {
	let entry = document.cookie.split("; ").find((cookie) => cookie.startsWith("theme-settings="));
	if (!entry) return null;
	return JSON.parse(atob(entry.slice("theme-settings=".length))) as ThemeEditorSettings;
}

/** Every editor mounted by the running test. */
let mounted: RenderResult[] = [];

beforeAll(() => worker.start({ onUnhandledRequest: "error", quiet: true }));

afterEach(() => {
	worker.resetHandlers();
	for (let result of mounted.splice(0)) result.cleanup();
	document.body.replaceChildren();
	problems = [];
	posted = [];
	document.cookie = "theme-settings=; Path=/; Max-Age=0";
});

afterAll(() => worker.stop());

/** The editor as the page lays it out: a layout and one partial, each with its problems. */
function mountEditor(
	view: "editor" | "preview" = "editor",
	options: { settings?: Partial<ThemeEditorSettings>; saveData?: boolean } = {},
) {
	let settings = { ...DEFAULT_THEME_EDITOR_SETTINGS, ...options.settings };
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
				<span data-discard hidden>
					<button type="button">Discard</button>
				</span>
				<a href="#discarded" id="discard-confirm" data-discard-confirm>
					Discard Changes
				</a>
				<form id="settings" method="dialog">
					<input
						name="fontSize"
						type="number"
						min={12}
						max={20}
						step={1}
						required
						defaultValue={String(settings.fontSize)}
					/>
					<input
						type="radio"
						name="indent"
						value="tab"
						defaultChecked={settings.indent === "tab"}
					/>
					<input type="radio" name="indent" value="2" defaultChecked={settings.indent === 2} />
					<input type="radio" name="indent" value="4" defaultChecked={settings.indent === 4} />
					<input type="checkbox" name="wrap" defaultChecked={settings.wrap} />
					<input type="checkbox" name="lineNumbers" defaultChecked={settings.lineNumbers} />
					<input type="checkbox" name="liveCheck" defaultChecked={settings.liveCheck} />
					<input type="checkbox" name="autoRefresh" defaultChecked={settings.autoRefresh} />
					<input
						name="checkDelay"
						type="number"
						min={200}
						max={3000}
						step={100}
						required
						defaultValue={String(settings.checkDelay)}
					/>
					<input type="radio" name="preview_width" value="fit" defaultChecked />
					<input type="radio" name="preview_width" value="1280" />
					<input type="radio" name="preview_scheme" value="system" defaultChecked />
				</form>
				<div data-preview-area style={{ inlineSize: "640px", blockSize: "400px", display: "flex" }}>
					<div data-preview-stage>
						<iframe name="preview" title="Preview" />
					</div>
				</div>
				<ThemeEditorBehavior
					formId="theme-editor"
					checkUrl={CHECK_URL}
					previewUrl={PREVIEW_URL}
					frameName="preview"
					settingsFormId="settings"
					settings={settings}
					saveData={options.saveData ?? false}
					cookie="theme-settings"
					cookiePath="/"
				/>
			</div>,
			{ container: host },
		),
	);
	return {
		form: host.querySelector<HTMLFormElement>("#theme-editor")!,
		layout: host.querySelector<HTMLTextAreaElement>("#source-layout")!,
		frame: host.querySelector<HTMLIFrameElement>("iframe")!,
		settingsForm: host.querySelector<HTMLFormElement>("#settings")!,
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

	test("applies the chosen font size and keeps it in the settings cookie", async () => {
		let { form, settingsForm } = mountEditor();

		await userEvent.fill(settingsForm.elements.namedItem("fontSize") as HTMLElement, "18");

		expect(form.dataset.fontSize).toBe("18");
		expect(form.style.getPropertyValue("--ui-code-editor-font-size")).toBe("18px");
		expect(storedSettings()?.fontSize).toBe(18);
	});

	test("ignores a font size outside the range until it is valid again", async () => {
		let { form, settingsForm } = mountEditor();
		let input = settingsForm.elements.namedItem("fontSize") as HTMLElement;

		await userEvent.fill(input, "40");
		expect(form.dataset.fontSize ?? "15").toBe("15");

		await userEvent.fill(input, "13");
		expect(form.dataset.fontSize).toBe("13");
	});

	test("applies indentation, wrapping and line numbers to every code editor", async () => {
		let { form, settingsForm } = mountEditor();
		let field = (name: string) => settingsForm.querySelector<HTMLElement>(`[name=${name}]`)!;

		await userEvent.click(settingsForm.querySelector<HTMLElement>("[name=indent][value='4']")!);
		await userEvent.click(field("wrap"));
		await userEvent.click(field("lineNumbers"));

		for (let editor of form.querySelectorAll<HTMLElement>('[data-slot="code-editor"]')) {
			expect(editor.dataset.indent).toBe("4");
			expect(editor.hasAttribute("data-wrap")).toBe(true);
			expect(editor.dataset.lineNumbers).toBe("off");
		}
		expect(storedSettings()).toMatchObject({ indent: 4, wrap: true, lineNumbers: false });
	});

	test("checks nothing as you type with live checking off", async () => {
		let { layout } = mountEditor("editor", { settings: { liveCheck: false, checkDelay: 200 } });

		await userEvent.type(layout, "x");
		await new Promise((resolve) => setTimeout(resolve, 400));

		expect(posted).toEqual([]);
	});

	test("leaves a showing preview alone as you type with auto-refresh off", async () => {
		let { layout, frame } = mountEditor("preview", { settings: { autoRefresh: false } });
		await vi.waitFor(() => expect(frame.srcdoc).toContain("<main>"));
		posted = [];

		await userEvent.type(layout, "!");

		await vi.waitFor(() => expect(posted.length).toBeGreaterThan(0));
		expect(posted.map((entry) => entry.url)).toEqual([CHECK_URL]);
	});

	test("saving data, typing checks and previews nothing until Refresh", async () => {
		let { form, layout } = mountEditor("preview", {
			saveData: true,
			settings: { checkDelay: 200 },
		});
		await vi.waitFor(() => expect(posted.map((entry) => entry.url)).toEqual([PREVIEW_URL]));
		posted = [];

		await userEvent.type(layout, "x");
		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(posted).toEqual([]);

		form.requestSubmit(form.querySelector<HTMLButtonElement>("#refresh")!);
		await vi.waitFor(() => expect(posted.map((entry) => entry.url)).toEqual([PREVIEW_URL]));
	});

	test("closing the editor while a check and a preview are still arriving stops both quietly", async () => {
		let arriving = 0;
		for (let url of [CHECK_URL, PREVIEW_URL]) {
			worker.use(
				http.post(`*${url}`, () => {
					arriving++;
					let body = new ReadableStream({
						start(controller) {
							controller.enqueue(new TextEncoder().encode("{"));
						},
					});
					return new HttpResponse(body);
				}),
			);
		}
		let rejections: unknown[] = [];
		let onRejection = (event: PromiseRejectionEvent) => {
			event.preventDefault();
			rejections.push(event.reason);
		};
		window.addEventListener("unhandledrejection", onRejection);
		let { layout } = mountEditor("preview", { settings: { checkDelay: 200 } });
		await userEvent.type(layout, "x");
		await vi.waitFor(() => expect(arriving).toBeGreaterThanOrEqual(3));
		await new Promise((resolve) => setTimeout(resolve, 100));

		for (let result of mounted.splice(0)) result.cleanup();
		await new Promise((resolve) => setTimeout(resolve, 50));

		window.removeEventListener("unhandledrejection", onRejection);
		expect(rejections).toEqual([]);
	});

	test("draws a wider preview at its width, scaled down to fit the pane", async () => {
		let { frame, settingsForm } = mountEditor("preview");

		await userEvent.click(
			settingsForm.querySelector<HTMLElement>("[name=preview_width][value='1280']")!,
		);

		expect(frame.style.inlineSize).toBe("1280px");
		expect(frame.style.transform).toBe("scale(0.5)");
		expect(frame.getBoundingClientRect().width).toBeCloseTo(640, 0);
		expect(storedSettings()?.previewWidth).toBe(1280);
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

	test("offers Discard once there are edits, and lets a confirmed discard leave", async () => {
		let { layout } = mountEditor();
		let discard = document.querySelector<HTMLElement>("[data-discard]")!;
		let leaveAsks = () => {
			let event = new Event("beforeunload", { cancelable: true });
			window.dispatchEvent(event);
			return event.defaultPrevented;
		};

		expect(discard.hidden).toBe(true);
		await userEvent.type(layout, "x");
		expect(discard.hidden).toBe(false);
		expect(leaveAsks()).toBe(true);

		await userEvent.click(document.querySelector<HTMLElement>("#discard-confirm")!);
		expect(leaveAsks()).toBe(false);
	});
});
