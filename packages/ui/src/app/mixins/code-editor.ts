/**
 * Why JS: colouring code as it is typed, numbering its lines, Tab as indentation and jumping
 * to a line all react to each keystroke. No-JS baseline: the editor is a plain monospace
 * `<textarea>` that posts with its form; the overlay and the numbers stay hidden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MixinFactory } from "@remix-run/component";

import { createMixin } from "@remix-run/component";

import type { CodeEdit } from "../utils/code-editor-text.js";

import { asCommandEvent } from "../../utils/command-event.js";
import {
	countLines,
	indentLines,
	lineColumnOffset,
	outdentLines,
	parseLinePosition,
} from "../utils/code-editor-text.js";

/** The custom command a `<button commandfor command>` sends an editor's textarea to move its caret. */
export const CODE_EDITOR_GO_TO_LINE = "--go-to-line";

/** Turns a text into the runs it highlights as; `plain` runs draw without a colour. */
type Tokenizer = (code: string, language: string) => ReadonlyArray<{ type: string; value: string }>;

/** Types for {@link codeEditor}. */
export namespace CodeEditorMixin {
	/** Configuration for {@link codeEditor}. */
	export interface Options {
		/** The language the overlay highlights as; changing it repaints. */
		language: string;
	}
}

/** The one tokenizer every editor on the page shares, loaded in its own chunk on first use. */
let tokenizerPromise: Promise<Tokenizer> | undefined;

/** Starts loading `@sdxc/highlight` once, so a page without an editor never downloads it. */
function loadTokenizer(): Promise<Tokenizer> {
	tokenizerPromise ??= import("@sdxc/highlight").then((module) => module.tokenize);
	return tokenizerPromise;
}

/**
 * Applied to a code editor's root (`[data-slot="code-editor"]`): marks it `data-ready`, paints
 * the textarea's text highlighted into the overlay and numbers its lines on every input, keeps
 * both aligned with the textarea's scroll, and answers Tab, Shift+Tab and the go-to-line command.
 *
 * @example <div data-slot="code-editor" mix={codeEditor({ language: "html" })}>…</div>
 */
export const codeEditor: MixinFactory<HTMLElement, [options: CodeEditorMixin.Options]> =
	createMixin<HTMLElement, [options: CodeEditorMixin.Options]>((handle) => {
		let options: CodeEditorMixin.Options | undefined;
		let controller: AbortController | undefined;
		let repaint: (() => void) | undefined;

		handle.addEventListener("insert", (event) => {
			controller?.abort();
			controller = new AbortController();
			if (options) repaint = connect(event.node, () => options!, controller.signal);
		});

		handle.addEventListener("remove", () => {
			controller?.abort();
			controller = undefined;
			repaint = undefined;
		});

		return (next) => {
			let previous = options;
			options = next;
			if (repaint && previous && previous.language !== next.language) repaint();
		};
	});

/**
 * Wires the editor's parts until `signal` aborts.
 *
 * @returns Repaints the overlay, for a language change.
 */
function connect(
	root: HTMLElement,
	read: () => CodeEditorMixin.Options,
	signal: AbortSignal,
): () => void {
	let textarea = root.querySelector("textarea");
	let code = root.querySelector<HTMLElement>('[data-slot="code-editor-highlight"] > code');
	let numbers = root.querySelector<HTMLElement>('[data-slot="code-editor-numbers"]');
	if (!textarea || !code || !numbers) return () => {};
	let field = textarea;
	let overlay = code;
	let gutter = numbers;
	let tokenize: Tokenizer | undefined;
	let lines = 0;
	let releaseTab = false;

	/** Redraws the overlay and, when the count changed, the line numbers. */
	function paint(): void {
		let value = field.value;
		overlay.replaceChildren(highlighted(value, read().language, tokenize));
		let count = countLines(value);
		if (count !== lines) {
			lines = count;
			gutter.textContent = Array.from({ length: count }, (_, index) => index + 1).join("\n");
			root.style.setProperty("--code-editor-digits", String(String(count).length));
		}
		follow();
	}

	/** Moves the overlay and the numbers by the textarea's scroll, so each line stays beside its own. */
	function follow(): void {
		overlay.style.transform = `translate(${-field.scrollLeft}px, ${-field.scrollTop}px)`;
		gutter.style.transform = `translateY(${-field.scrollTop}px)`;
	}

	/** Answers Tab and Shift+Tab; after Escape, the next Tab moves focus as it normally does. */
	function keydown(event: KeyboardEvent): void {
		if (event.key === "Escape") {
			releaseTab = true;
			return;
		}
		if (event.key !== "Tab") {
			if (event.key !== "Shift") releaseTab = false;
			return;
		}
		if (releaseTab || event.altKey || event.ctrlKey || event.metaKey) {
			releaseTab = false;
			return;
		}
		event.preventDefault();
		let { selectionStart: start, selectionEnd: end, value } = field;
		if (event.shiftKey) return apply(field, outdentLines(value, start, end));
		if (!value.slice(start, end).includes("\n")) {
			return apply(field, {
				from: start,
				to: end,
				text: "\t",
				selectionStart: start + 1,
				selectionEnd: start + 1,
			});
		}
		apply(field, indentLines(value, start, end));
	}

	/** Moves the caret to the `line:column` the invoking button's `value` names. */
	function command(event: Event): void {
		let { command: name, source } = asCommandEvent(event);
		if (name !== CODE_EDITOR_GO_TO_LINE) return;
		let target = parseLinePosition(source instanceof HTMLButtonElement ? source.value : "");
		if (!target) return;
		let offset = lineColumnOffset(field.value, target.line, target.column);
		field.focus({ preventScroll: true });
		field.setSelectionRange(offset, offset);
		revealLine(field, countLines(field.value.slice(0, offset)));
		follow();
	}

	field.addEventListener("input", paint, { signal });
	field.addEventListener("scroll", follow, { signal, passive: true });
	field.addEventListener("keydown", keydown, { signal });
	field.addEventListener("blur", () => (releaseTab = false), { signal });
	field.addEventListener("command", command, { signal });
	field.form?.addEventListener("reset", () => setTimeout(paint), { signal });

	paint();
	root.setAttribute("data-ready", "");
	void loadTokenizer().then((loaded) => {
		if (signal.aborted) return;
		tokenize = loaded;
		paint();
	});
	return paint;
}

/**
 * The overlay's content: each highlighted run as a `span.token.<type>` that the code token
 * rules colour, and a closing newline so a trailing empty line still takes its height.
 */
function highlighted(value: string, language: string, tokenize?: Tokenizer): DocumentFragment {
	let fragment = document.createDocumentFragment();
	let runs = tokenize ? tokenize(value, language) : [{ type: "plain", value }];
	for (let run of runs) {
		if (run.type === "plain") {
			fragment.append(run.value);
			continue;
		}
		let span = document.createElement("span");
		span.className = `token ${run.type}`;
		span.textContent = run.value;
		fragment.append(span);
	}
	fragment.append("\n");
	return fragment;
}

/**
 * Applies one edit through `execCommand("insertText")`, which keeps the browser's undo
 * history; where the browser refuses it, the text is set directly and an `input` event is
 * dispatched, so listeners hear every change either way.
 */
function apply(field: HTMLTextAreaElement, edit: CodeEdit): void {
	if (field.value.slice(edit.from, edit.to) !== edit.text) {
		let expected = field.value.slice(0, edit.from) + edit.text + field.value.slice(edit.to);
		field.setSelectionRange(edit.from, edit.to);
		let applied =
			typeof document.execCommand === "function" &&
			document.activeElement === field &&
			document.execCommand(edit.text === "" ? "delete" : "insertText", false, edit.text);
		if (!applied || field.value !== expected) {
			field.value = expected;
			field.dispatchEvent(new Event("input", { bubbles: true }));
		}
	}
	field.setSelectionRange(edit.selectionStart, edit.selectionEnd);
}

/** Scrolls `line` (1-based) to the middle of the textarea when it sits outside the visible lines. */
function revealLine(field: HTMLTextAreaElement, line: number): void {
	let style = getComputedStyle(field);
	let height = Number.parseFloat(style.lineHeight);
	let top = Number.parseFloat(style.paddingTop) + (line - 1) * height;
	if (top >= field.scrollTop && top + height <= field.scrollTop + field.clientHeight) return;
	field.scrollTop = Math.max(0, top - (field.clientHeight - height) / 2);
}
