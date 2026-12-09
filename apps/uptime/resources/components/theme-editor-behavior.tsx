/**
 * The theme editor's script: checks the unsaved theme as the author types and reports its
 * problems to each file's list, refreshes the preview frame while it shows, applies the
 * chosen font size, and asks before a page change would discard unsaved edits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

import type { ThemeProblemItem, ThemeProblemsDetail } from "~/resources/components/theme-problems";

import { THEME_PROBLEMS_EVENT } from "~/resources/components/theme-problems";

/** How long typing pauses before the theme is checked and the preview refreshed, in milliseconds. */
const PAUSE_MS = 500;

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
	/** The font size field; the cookie it writes is read back on the next visit. */
	fontInputId: string;
	/** The font size cookie's name, holding the size base64-encoded as the server reads it. */
	fontCookie: string;
	/** The path the font size cookie is sent under. */
	fontCookiePath: string;
};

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
							let { problems } = (await response.json()) as { problems: CheckedProblem[] };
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
							frame.srcdoc = await response.text();
						}

						/** Marks the theme unsaved and, once typing pauses, checks and previews it. */
						function edited() {
							unsaved = true;
							clearTimeout(timer);
							timer = setTimeout(() => {
								void check();
								if (currentView(editor) !== "editor") void preview();
							}, PAUSE_MS);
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
								if (target.name === "theme_enabled") unsaved = true;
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
						window.addEventListener(
							"beforeunload",
							(event) => {
								if (unsaved && !leaving) event.preventDefault();
							},
							{ signal },
						);

						let fontInput = document.getElementById(props.fontInputId);
						if (fontInput instanceof HTMLInputElement) {
							let field = fontInput;
							field.addEventListener(
								"input",
								() => {
									let size = field.valueAsNumber;
									if (!Number.isInteger(size) || !field.checkValidity()) return;
									editor.dataset.fontSize = String(size);
									editor.style.setProperty("--ui-code-editor-font-size", `${size}px`);
									document.cookie = `${props.fontCookie}=${btoa(String(size))}; Path=${props.fontCookiePath}; Max-Age=31536000; SameSite=Lax`;
								},
								{ signal },
							);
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
