/**
 * The theme editor's script: checks the unsaved theme as the author types and reports its
 * problems to each file's list, refreshes the preview frame while it shows, applies and stores
 * the editor's settings, offers Discard once there are edits, and asks before any other page
 * change would discard them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

import type { ThemeEditorSettings } from "~/app/services/theme-editor-settings";
import type { ThemeProblemItem, ThemeProblemsDetail } from "~/resources/components/theme-problems";

import { THEME_PROBLEMS_EVENT } from "~/resources/components/theme-problems";

/** The key the live check files a problem with no template under. */
export const WHOLE_THEME_KEY = "theme";

/** Props are declared as a `type` alias to satisfy `SerializableProps`. */
type ThemeEditorBehaviorProps = {
	/** The editor's form, which every field belongs to. */
	formId: string;
	/** Where the form posts to be checked; it answers `{ problems }` as JSON. */
	checkUrl: string;
	/** Where the form posts to be previewed; it answers the rendered page as HTML. */
	previewUrl: string;
	/** The preview frame's name, which the preview pane's Refresh button targets. */
	frameName: string;
	/** The form holding the editor's settings, the preview's width and colours included. */
	settingsFormId: string;
	/** The settings the page rendered with, which the form's controls start from. */
	settings: ThemeEditorSettings;
	/** The request asked to save data, so checking and the preview wait for the author. */
	saveData: boolean;
	/** The settings cookie's name, holding them as base64 JSON as the server reads it. */
	cookie: string;
	/** The path the settings cookie is sent under. */
	cookiePath: string;
};

/** What the connection reports about saving data, where the browser exposes it. */
interface SaveDataConnection {
	saveData?: boolean;
}

/**
 * Reads the settings form's controls into settings, keeping the last accepted value of a
 * field that holds no valid number right now, so a half-typed size changes nothing.
 */
function readSettings(form: HTMLFormElement, last: ThemeEditorSettings): ThemeEditorSettings {
	let field = (name: string) => form.elements.namedItem(name);
	let checked = (name: string) => {
		let control = field(name);
		return control instanceof HTMLInputElement ? control.checked : false;
	};
	let choice = (name: string) => {
		let control = field(name);
		return control instanceof RadioNodeList ? control.value : "";
	};
	let whole = (name: string, fallback: number) => {
		let control = field(name);
		if (!(control instanceof HTMLInputElement) || !control.checkValidity()) return fallback;
		return Number.isInteger(control.valueAsNumber) ? control.valueAsNumber : fallback;
	};
	let width = choice("preview_width");
	let scheme = choice("preview_scheme");
	return {
		fontSize: whole("fontSize", last.fontSize),
		indent: indentFrom(choice("indent")),
		wrap: checked("wrap"),
		lineNumbers: checked("lineNumbers"),
		liveCheck: checked("liveCheck"),
		checkDelay: whole("checkDelay", last.checkDelay),
		autoRefresh: checked("autoRefresh"),
		previewWidth:
			width === "fit" || width === ""
				? null
				: (Number(width) as ThemeEditorSettings["previewWidth"]),
		previewScheme: scheme === "light" || scheme === "dark" ? scheme : "system",
	};
}

/** The indentation a choice names, tabs for any it does not. */
function indentFrom(choice: string): ThemeEditorSettings["indent"] {
	if (choice === "2") return 2;
	if (choice === "4") return 4;
	return "tab";
}

/** Draws every code editor in `form` with the settings' size, indentation, wrapping and gutter. */
function applyToEditors(form: HTMLFormElement, settings: ThemeEditorSettings) {
	form.dataset.fontSize = String(settings.fontSize);
	form.style.setProperty("--ui-code-editor-font-size", `${settings.fontSize}px`);
	for (let editor of form.querySelectorAll<HTMLElement>('[data-slot="code-editor"]')) {
		editor.dataset.indent = String(settings.indent);
		editor.toggleAttribute("data-wrap", settings.wrap);
		if (settings.lineNumbers) editor.removeAttribute("data-line-numbers");
		else editor.setAttribute("data-line-numbers", "off");
	}
}

/**
 * Draws the preview frame at the chosen width, scaled down as a whole when the pane is
 * narrower, so the page lays out as it would on a screen that wide; the pane's own width
 * fills it without scaling.
 */
function fitPreview(frame: HTMLIFrameElement, width: number | null) {
	let stage = frame.parentElement;
	let area = stage?.parentElement;
	if (!stage || !area) return;
	if (width === null) {
		stage.style.inlineSize = "";
		frame.style.inlineSize = frame.style.blockSize = frame.style.transform = "";
		frame.style.maxInlineSize = "";
		area.style.overflow = "";
		return;
	}
	let scale = Math.min(1, area.clientWidth / width);
	stage.style.inlineSize = `${Math.floor(width * scale)}px`;
	frame.style.inlineSize = `${width}px`;
	frame.style.maxInlineSize = "none";
	frame.style.blockSize = `${area.clientHeight / scale}px`;
	frame.style.transform = scale < 1 ? `scale(${scale})` : "";
	area.style.overflow = "hidden";
}

/** A problem as the check endpoint answers it. */
interface CheckedProblem extends ThemeProblemItem {
	template: string | null;
}

/**
 * Files each problem under the key of the file it names: the layout, a partial by the name in
 * its name field now, or the whole theme when it names no template or one no longer present.
 */
function problemsByFile(form: HTMLFormElement, problems: CheckedProblem[]): ThemeProblemsDetail {
	let keys = new Map<string, string>([["layout", "layout"]]);
	for (let input of form.querySelectorAll<HTMLInputElement>("input[data-file-key]")) {
		let name = input.value.trim();
		if (name && !keys.has(name)) keys.set(name, input.dataset.fileKey ?? WHOLE_THEME_KEY);
	}
	let detail: ThemeProblemsDetail = {};
	for (let { template, message, line, column } of problems) {
		let key = (template !== null && keys.get(template)) || WHOLE_THEME_KEY;
		(detail[key] ??= []).push({ message, line, column });
	}
	return detail;
}

/** The view the editor shows: the code alone, the preview alone, or both side by side. */
function currentView(form: HTMLFormElement): string {
	return (
		form.querySelector<HTMLInputElement>('input[name="editor_view"]:checked')?.value ?? "editor"
	);
}

/**
 * Wires the editor's form. Edits mark it unsaved until a save submits it; a pause in typing
 * checks it and, when the preview shows, refreshes it. Nothing renders: the island is behavior.
 */
export const ThemeEditorBehavior = clientEntry(
	import.meta.url,
	function ThemeEditorBehavior(handle: Handle<ThemeEditorBehaviorProps>) {
		return () => (
			<span
				hidden
				mix={[
					ref<HTMLElement>((_node, signal) => {
						let props = handle.props;
						let form = document.getElementById(props.formId);
						if (!(form instanceof HTMLFormElement)) return;
						let editor = form;
						let frame = document.querySelector<HTMLIFrameElement>(
							`iframe[name="${props.frameName}"]`,
						);
						let settingsForm = document.getElementById(props.settingsFormId);
						let settings = props.settings;
						let saveData =
							props.saveData ||
							(navigator as Navigator & { connection?: SaveDataConnection }).connection
								?.saveData === true;
						if (saveData) {
							document.querySelector("[data-save-data-notice]")?.removeAttribute("hidden");
						}
						let unsaved = false;
						let leaving = false;
						let timer: ReturnType<typeof setTimeout> | undefined;
						let checking: AbortController | undefined;
						let previewing: AbortController | undefined;

						/** Posts the form to the check endpoint and hands each file its problems. */
						async function check() {
							checking?.abort();
							checking = new AbortController();
							let response = await fetch(props.checkUrl, {
								method: "POST",
								body: new FormData(editor),
								headers: { Accept: "application/json" },
								signal: checking.signal,
							}).catch(() => null);
							if (!response?.ok) return;
							let body: unknown = await response.json().catch(() => null);
							if (!body) return;
							let { problems } = body as { problems: CheckedProblem[] };
							document.dispatchEvent(
								new CustomEvent(THEME_PROBLEMS_EVENT, {
									detail: problemsByFile(editor, problems),
								}),
							);
						}

						/**
						 * Renders the unsaved theme into the preview frame as its `srcdoc`, so a refresh
						 * adds no entry to the tab's history and the frame keeps its last good page until
						 * the next one arrives.
						 */
						async function preview() {
							if (!frame) return;
							previewing?.abort();
							previewing = new AbortController();
							let response = await fetch(props.previewUrl, {
								method: "POST",
								body: new FormData(editor),
								signal: previewing.signal,
							}).catch(() => null);
							if (!response?.ok) return;
							let page = await response.text().catch(() => null);
							if (page === null) return;
							frame.srcdoc = page;
						}

						/** Marks the theme unsaved and offers to discard it. */
						function markUnsaved() {
							unsaved = true;
							for (let discard of document.querySelectorAll("[data-discard]")) {
								discard.removeAttribute("hidden");
							}
						}

						/**
						 * Marks the theme unsaved and, once typing pauses, checks it and refreshes a
						 * showing preview as the settings allow; saving data, both wait for the author.
						 */
						function edited() {
							markUnsaved();
							clearTimeout(timer);
							if (saveData) return;
							timer = setTimeout(() => {
								if (settings.liveCheck) void check();
								if (settings.autoRefresh && currentView(editor) !== "editor") void preview();
							}, settings.checkDelay);
						}

						/** Applies and stores the settings form's values as they change. */
						function changedSettings() {
							if (!(settingsForm instanceof HTMLFormElement)) return;
							settings = readSettings(settingsForm, settings);
							applyToEditors(editor, settings);
							if (frame) fitPreview(frame, settings.previewWidth);
							document.cookie = `${props.cookie}=${btoa(JSON.stringify(settings))}; Path=${props.cookiePath}; Max-Age=31536000; SameSite=Lax`;
						}

						editor.addEventListener("input", edited, { signal });
						document.addEventListener(
							"change",
							(event) => {
								let target = event.target;
								if (!(target instanceof HTMLInputElement) || target.form !== editor) return;
								if (target.name === "editor_view") {
									if (target.value !== "editor") void preview();
									return;
								}
								if (target.name === "theme_enabled") markUnsaved();
							},
							{ signal },
						);
						editor.addEventListener(
							"submit",
							(event) => {
								let submitter = event.submitter;
								if (
									submitter instanceof HTMLButtonElement &&
									submitter.formTarget === props.frameName
								) {
									event.preventDefault();
									void preview();
									return;
								}
								leaving = true;
							},
							{ signal },
						);
						document.addEventListener(
							"click",
							(event) => {
								if (
									event.target instanceof Element &&
									event.target.closest("[data-discard-confirm]")
								) {
									leaving = true;
								}
							},
							{ signal },
						);
						window.addEventListener(
							"beforeunload",
							(event) => {
								if (unsaved && !leaving) event.preventDefault();
							},
							{ signal },
						);

						for (let type of ["input", "change"]) {
							document.addEventListener(
								type,
								(event) => {
									let target = event.target;
									let owner = target instanceof HTMLInputElement ? target.form : null;
									if (owner?.id === props.settingsFormId) changedSettings();
								},
								{ signal },
							);
						}
						if (frame) {
							let preview = frame;
							let area = preview.parentElement?.parentElement;
							let resize = new ResizeObserver(() => fitPreview(preview, settings.previewWidth));
							if (area) resize.observe(area);
							signal.addEventListener("abort", () => resize.disconnect());
							fitPreview(preview, settings.previewWidth);
						}

						if (currentView(editor) !== "editor") void preview();
						signal.addEventListener("abort", () => {
							clearTimeout(timer);
							checking?.abort();
							previewing?.abort();
						});
					}),
				]}
			/>
		);
	},
);
