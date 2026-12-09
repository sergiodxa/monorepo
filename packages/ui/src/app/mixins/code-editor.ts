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
	let numbered = "";
	let releaseTab = false;

	/** Redraws the overlay, then the line numbers when their count or a wrapped line's height changed. */
	function paint(): void {
		overlay.replaceChildren(...highlightedLines(field.value, read().language, tokenize));
		number();
		follow();
	}

	/**
	 * Numbers each line in the gutter. A wrapped line is as tall as its rows, so with wrapping
	 * on every number takes its line's measured height and stays beside the line's first row.
	 */
	function number(): void {
		let rows = Array.from(overlay.children, (line) =>
			root.hasAttribute("data-wrap") ? (line as HTMLElement).offsetHeight : 0,
		);
		let key = rows.join(",");
		if (key === numbered) return;
		numbered = key;
		gutter.replaceChildren(
			...rows.map((height, index) => {
				let line = document.createElement("div");
				line.textContent = String(index + 1);
				if (height) line.style.blockSize = `${height}px`;
				return line;
			}),
		);
		root.style.setProperty("--code-editor-digits", String(String(rows.length).length));
	}

	/**
	 * One level of indentation as the root's `data-indent` names it now: a tab, as wide as
	 * `data-tab-size` (4 when unset), or that many spaces.
	 */
	function indentUnit(): { unit: string; width: number } {
		let indent = root.dataset.indent;
		let spaces = Number(indent);
		if (indent === "tab" || !Number.isInteger(spaces) || spaces < 1) {
			let size = Number(root.dataset.tabSize);
			return { unit: "\t", width: Number.isInteger(size) && size > 0 ? size : 4 };
		}
		return { unit: " ".repeat(spaces), width: spaces };
	}

	/** Follows a page's change to the root's wrapping, indentation or tab width, then renumbers. */
	function configure(): void {
		let wrap = root.hasAttribute("data-wrap");
		field.wrap = wrap ? "soft" : "off";
		root.style.setProperty("--code-editor-tab-size", String(indentUnit().width));
		numbered = "";
		number();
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
		let { unit, width } = indentUnit();
		if (event.shiftKey) return apply(field, outdentLines(value, start, end, width));
		if (!value.slice(start, end).includes("\n")) {
			return apply(field, {
				from: start,
				to: end,
				text: unit,
				selectionStart: start + unit.length,
				selectionEnd: start + unit.length,
			});
		}
		apply(field, indentLines(value, start, end, unit));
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
		revealLine(field, overlay, countLines(field.value.slice(0, offset)));
		follow();
	}

	field.addEventListener("input", paint, { signal });
	field.addEventListener("scroll", follow, { signal, passive: true });
	field.addEventListener("keydown", keydown, { signal });
	field.addEventListener("blur", () => (releaseTab = false), { signal });
	field.addEventListener("command", command, { signal });
	field.form?.addEventListener("reset", () => setTimeout(paint), { signal });
	let attributes = new MutationObserver(configure);
	attributes.observe(root, {
		attributes: true,
		attributeFilter: ["data-wrap", "data-indent", "data-tab-size"],
	});
	let resize = new ResizeObserver(() => {
		if (root.hasAttribute("data-wrap")) number();
	});
	resize.observe(field);
	signal.addEventListener("abort", () => {
		attributes.disconnect();
		resize.disconnect();
	});

	configure();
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
 * The overlay's content, one block per line so a wrapped line's height can be measured: each
 * highlighted run as a `span.token.<type>` that the code token rules colour, split where it
 * crosses a line break.
 */
function highlightedLines(value: string, language: string, tokenize?: Tokenizer): HTMLElement[] {
	let line = document.createElement("div");
	let lines = [line];
	let runs = tokenize ? tokenize(value, language) : [{ type: "plain", value }];
	for (let run of runs) {
		let parts = run.value.split("\n");
		for (let [index, part] of parts.entries()) {
			if (index > 0) {
				line = document.createElement("div");
				lines.push(line);
			}
			if (!part) continue;
			if (run.type === "plain") {
				line.appendChild(document.createTextNode(part));
				continue;
			}
			let span = document.createElement("span");
			span.className = `token ${run.type}`;
			span.textContent = part;
			line.appendChild(span);
		}
	}
	return lines;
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

/**
 * Scrolls `line` (1-based) to the middle of the textarea when it sits outside the visible
 * lines, placing it by the overlay's drawn line so a wrapped line above it counts in full.
 */
function revealLine(field: HTMLTextAreaElement, overlay: HTMLElement, line: number): void {
	let drawn = overlay.children[line - 1] as HTMLElement | undefined;
	let height = drawn?.offsetHeight ?? Number.parseFloat(getComputedStyle(field).lineHeight);
	let top = drawn?.offsetTop ?? 0;
	if (top >= field.scrollTop && top + height <= field.scrollTop + field.clientHeight) return;
	field.scrollTop = Math.max(0, top - (field.clientHeight - height) / 2);
}
