/**
 * Drives the code editor in a real browser: typed code shows highlighted beneath the field,
 * the gutter follows the line count and the scroll, Tab and Shift+Tab indent with native
 * undo, a go-to-line button moves the caret, and the code posts with its form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { describe, expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";

import type { CodeEditorProps } from "./code-editor.js";

import { CODE_EDITOR_GO_TO_LINE, CodeEditor } from "./code-editor.js";

import "../reset.css";
import "../theme.css";

/** Mounts `node` and returns the editor's parts once the tokenizer has painted. */
async function mount(node: RemixNode) {
	let mounted = render(node);
	onTestFinished(mounted.cleanup);
	let root = mounted.container.querySelector<HTMLElement>('[data-slot="code-editor"]')!;
	let textarea = root.querySelector("textarea")!;
	let code = root.querySelector<HTMLElement>('[data-slot="code-editor-highlight"] > code')!;
	let numbers = root.querySelector<HTMLElement>('[data-slot="code-editor-numbers"]')!;
	await expect.poll(() => root.hasAttribute("data-ready")).toBe(true);
	return { mounted, root, textarea, code, numbers };
}

/** An editor with the given props over sensible defaults. */
function editor(props: Partial<CodeEditorProps> = {}) {
	return <CodeEditor id="source" name="source" language="javascript" {...props} />;
}

/** The numbers the gutter draws, in order. */
function gutterNumbers(numbers: HTMLElement): string[] {
	return Array.from(numbers.children, (line) => line.textContent ?? "");
}

/** How many lines the gutter numbers. */
function gutterLines(numbers: HTMLElement): number {
	return numbers.children.length;
}

/** `count` lines of code, each long enough to scroll sideways in a narrow editor. */
function longCode(count: number): string {
	return Array.from(
		{ length: count },
		(_, index) => `let value${index} = "${"x".repeat(80)}";`,
	).join("\n");
}

describe("CodeEditor", () => {
	test("typed code shows coloured in the overlay while the field text is transparent", async () => {
		let { textarea, code } = await mount(editor());

		await userEvent.click(textarea);
		await userEvent.keyboard("let answer = 42;");

		await expect.poll(() => code.querySelector(".token.keyword")?.textContent).toBe("let");
		expect(code.textContent).toBe("let answer = 42;");
		let keyword = getComputedStyle(code.querySelector(".token.keyword")!).color;
		expect(keyword).not.toBe(getComputedStyle(code).color);
		expect(getComputedStyle(textarea).color).toBe("rgba(0, 0, 0, 0)");
		let field = textarea.getBoundingClientRect();
		let overlay = code.getBoundingClientRect();
		let fieldStyle = getComputedStyle(textarea);
		let overlayStyle = getComputedStyle(code);
		expect(overlay.top + Number.parseFloat(overlayStyle.paddingTop)).toBe(
			field.top + Number.parseFloat(fieldStyle.paddingTop),
		);
		expect(overlay.left + Number.parseFloat(overlayStyle.paddingLeft)).toBe(
			field.left + Number.parseFloat(fieldStyle.paddingLeft),
		);
		expect(overlayStyle.lineHeight).toBe(fieldStyle.lineHeight);
	});

	test("the gutter count follows added and removed lines", async () => {
		let { textarea, numbers } = await mount(editor({ defaultValue: "a" }));
		expect(gutterLines(numbers)).toBe(1);

		await userEvent.click(textarea);
		textarea.setSelectionRange(1, 1);
		await userEvent.keyboard("{Enter}b{Enter}c");
		expect(gutterLines(numbers)).toBe(3);
		expect(gutterNumbers(numbers)).toEqual(["1", "2", "3"]);

		await userEvent.keyboard("{Backspace}{Backspace}");
		expect(gutterLines(numbers)).toBe(2);
	});

	test("Tab inserts a tab, indents selected lines, and Shift+Tab outdents them", async () => {
		let { textarea } = await mount(editor({ defaultValue: "one\ntwo\nthree", indent: "tab" }));
		await userEvent.click(textarea);

		textarea.setSelectionRange(0, 0);
		await userEvent.keyboard("{Tab}");
		expect(textarea.value).toBe("\tone\ntwo\nthree");
		expect(document.activeElement).toBe(textarea);

		textarea.setSelectionRange(1, 7);
		await userEvent.keyboard("{Tab}");
		expect(textarea.value).toBe("\t\tone\n\ttwo\nthree");
		expect(textarea.value.slice(textarea.selectionStart, textarea.selectionEnd)).toBe("one\n\ttw");

		textarea.setSelectionRange(0, textarea.value.length);
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
		expect(textarea.value).toBe("\tone\ntwo\nthree");
	});

	test("undo after Tab restores the text", async () => {
		let { textarea } = await mount(editor({ defaultValue: "a\nb", indent: "tab" }));
		await userEvent.click(textarea);
		textarea.setSelectionRange(0, 3);

		await userEvent.keyboard("{Tab}");
		expect(textarea.value).toBe("\ta\n\tb");

		document.execCommand("undo");
		expect(textarea.value).toBe("a\nb");
	});

	test("Tab indents by two spaces by default and follows a changed data-indent", async () => {
		let { root, textarea } = await mount(editor({ defaultValue: "a\n    b" }));
		await userEvent.click(textarea);

		textarea.setSelectionRange(0, 0);
		await userEvent.keyboard("{Tab}");
		expect(textarea.value).toBe("  a\n    b");

		root.dataset.indent = "4";
		textarea.setSelectionRange(0, textarea.value.length);
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
		expect(textarea.value).toBe("a\nb");
		await expect.poll(() => getComputedStyle(textarea).tabSize).toBe("4");
	});

	test("draws tabs at the tab size and follows a changed data-tab-size", async () => {
		let { root, textarea } = await mount(
			editor({ defaultValue: "a\n  b", indent: "tab", tabSize: 2 }),
		);
		expect(getComputedStyle(textarea).tabSize).toBe("2");

		await userEvent.click(textarea);
		textarea.setSelectionRange(0, textarea.value.length);
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
		expect(textarea.value).toBe("a\nb");

		root.dataset.tabSize = "8";
		await expect.poll(() => getComputedStyle(textarea).tabSize).toBe("8");
	});

	test("wrapping keeps each line's number beside its first row and never scrolls sideways", async () => {
		let { textarea, code, numbers } = await mount(
			<div style={{ inlineSize: "320px", blockSize: "400px" }}>
				{editor({ defaultValue: `${"x".repeat(120)}\nnext`, wrap: true })}
			</div>,
		);

		expect(textarea.scrollWidth).toBeLessThanOrEqual(textarea.clientWidth);
		let [first, second] = Array.from(code.children) as HTMLElement[];
		expect(first!.offsetHeight).toBeGreaterThan(second!.offsetHeight);
		let [one, two] = Array.from(numbers.children) as HTMLElement[];
		expect(one!.offsetHeight).toBe(first!.offsetHeight);
		expect(two!.getBoundingClientRect().top - one!.getBoundingClientRect().top).toBe(
			second!.getBoundingClientRect().top - first!.getBoundingClientRect().top,
		);
	});

	test("wrapping turns on and off on a mounted editor", async () => {
		let { root, textarea } = await mount(
			<div style={{ inlineSize: "320px", blockSize: "400px" }}>
				{editor({ defaultValue: "x".repeat(120) })}
			</div>,
		);
		expect(textarea.scrollWidth).toBeGreaterThan(textarea.clientWidth);

		root.setAttribute("data-wrap", "");
		await expect.poll(() => textarea.scrollWidth <= textarea.clientWidth).toBe(true);

		root.removeAttribute("data-wrap");
		await expect.poll(() => textarea.scrollWidth > textarea.clientWidth).toBe(true);
	});

	test("the gutter hides without line numbers and the code takes its width", async () => {
		let { root, textarea } = await mount(editor({ lineNumbers: false }));
		let gutter = root.querySelector<HTMLElement>('[data-slot="code-editor-gutter"]')!;

		expect(getComputedStyle(gutter).display).toBe("none");
		expect(textarea.getBoundingClientRect().left).toBeCloseTo(
			root.getBoundingClientRect().left + 1,
			0,
		);

		root.removeAttribute("data-line-numbers");
		expect(getComputedStyle(gutter).display).not.toBe("none");
	});

	test("Escape then Tab moves focus out of the editor", async () => {
		let { textarea, mounted } = await mount(
			<div>
				{editor({ defaultValue: "a" })}
				<button type="button">After</button>
			</div>,
		);
		await userEvent.click(textarea);

		await userEvent.keyboard("{Escape}{Tab}");

		expect(textarea.value).toBe("a");
		expect(document.activeElement).toBe(mounted.container.querySelector("button"));
	});

	test("a go-to-line button moves the caret to the line and column and reveals the line", async () => {
		let { textarea, mounted } = await mount(
			<div style={{ blockSize: "120px" }}>
				{editor({ defaultValue: longCode(60), rows: 3 })}
				<button type="button" commandfor="source" command={CODE_EDITOR_GO_TO_LINE} value="40:5">
					Go
				</button>
			</div>,
		);

		await userEvent.click(mounted.container.querySelector("button")!);

		let expected = textarea.value.split("\n").slice(0, 39).join("\n").length + 1 + 4;
		expect(document.activeElement).toBe(textarea);
		expect(textarea.selectionStart).toBe(expected);
		expect(textarea.selectionEnd).toBe(expected);
		let lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight);
		let top = Number.parseFloat(getComputedStyle(textarea).paddingTop) + 39 * lineHeight;
		expect(top).toBeGreaterThanOrEqual(textarea.scrollTop);
		expect(top + lineHeight).toBeLessThanOrEqual(textarea.scrollTop + textarea.clientHeight);
	});

	test("the overlay and the gutter scroll with the textarea", async () => {
		let { textarea, code, numbers } = await mount(
			<div style={{ blockSize: "120px", inlineSize: "240px" }}>
				{editor({ defaultValue: longCode(50), rows: 3 })}
			</div>,
		);

		textarea.scrollTop = 200;
		textarea.scrollLeft = 60;
		textarea.dispatchEvent(new Event("scroll"));

		expect(textarea.scrollTop).toBe(200);
		expect(code.style.transform).toBe(`translate(-${textarea.scrollLeft}px, -200px)`);
		expect(numbers.style.transform).toBe("translateY(-200px)");
		let codePadding = Number.parseFloat(getComputedStyle(code).paddingTop);
		expect(code.getBoundingClientRect().top + codePadding).toBe(
			numbers.getBoundingClientRect().top,
		);
	});

	test("an ancestor's --ui-code-editor-font-size resizes a mounted editor", async () => {
		let { mounted, textarea, code, numbers } = await mount(
			<div>{editor({ defaultValue: "a", fontSize: 13 })}</div>,
		);
		expect(getComputedStyle(textarea).fontSize).toBe("13px");

		mounted.container.querySelector("div")!.style.setProperty("--ui-code-editor-font-size", "20px");

		for (let element of [textarea, code, numbers]) {
			expect(getComputedStyle(element).fontSize).toBe("20px");
			expect(getComputedStyle(element).lineHeight).toBe("32px");
		}
	});

	test("the code posts with its form", async () => {
		let { mounted, textarea } = await mount(
			<form>{editor({ name: "body", defaultValue: "<p>hi</p>", language: "html" })}</form>,
		);
		await userEvent.click(textarea);
		textarea.setSelectionRange(textarea.value.length, textarea.value.length);
		await userEvent.keyboard("!");

		let data = new FormData(mounted.container.querySelector("form")!);

		expect(textarea.value).toBe("<p>hi</p>!");
		expect(data.get("body")).toBe("<p>hi</p>!");
	});
});
