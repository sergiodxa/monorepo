/**
 * Client island: a small code editor that is a `<textarea>` under the hood, so it posts with
 * its form and keeps native undo, with the same text drawn highlighted beneath it, a line
 * number gutter, Tab as indentation and a go-to-line command any button can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { grid, relative } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { when } from "@sdxc/u/state";

import { codeEditor } from "./mixins/code-editor.js";
import { codeTokenRules } from "./styles/code-tokens.js";
import { countLines } from "./utils/code-editor-text.js";

export { CODE_EDITOR_GO_TO_LINE } from "./mixins/code-editor.js";

/** Font size, in pixels, when neither the prop nor an ancestor's `--ui-code-editor-font-size` sets one. */
const DEFAULT_FONT_SIZE = 15;

/** Visible lines the editor keeps at least when its container is shorter. */
const DEFAULT_ROWS = 10;

/** Line height as a multiple of the font size, so every size keeps the same rhythm. */
const LINE_HEIGHT = 1.6;

/**
 * Least width of the line number gutter, in `ch` of the editor's font; it holds numbers up
 * to 999 and widens by `1ch` per extra digit. A page fitting 80 columns of code sizes the
 * editor `80ch + CODE_EDITOR_GUTTER_CH + 2 × CODE_EDITOR_PADDING_CH` plus its 1px borders.
 */
export const CODE_EDITOR_GUTTER_CH = 5;

/** Inline padding on each side of the code, in `ch` of the editor's font. */
export const CODE_EDITOR_PADDING_CH = 1;

/** Block padding above the first line and below the last, in `em` of the editor's font. */
const PADDING_BLOCK_EM = 0.75;

/**
 * The font size every part reads: an ancestor's `--ui-code-editor-font-size` wins, so a page
 * can resize mounted editors live, and the root's own default fills in otherwise.
 */
const FONT_SIZE = "var(--ui-code-editor-font-size, var(--code-editor-font-size))";

/**
 * What one Tab adds: `"tab"` for a tab character, or a count of spaces. A tab character
 * draws as wide as the count, or four columns with `"tab"`.
 */
export type CodeEditorIndent = number | "tab";

/** Indentation when the prop sets none. */
const DEFAULT_INDENT: CodeEditorIndent = 2;

/** Characters a tab draws wide when the caller does not choose. */
const DEFAULT_TAB_SIZE = 4;

/**
 * Props {@link CodeEditor} serializes into the page for hydration, which is why they are a
 * `type`: `SerializableProps` rejects an interface.
 */
export type CodeEditorProps = {
	/** The textarea's `id`, which a `<label for>` and a `commandfor` button target. */
	id: string;
	/** The field name the code posts under. */
	name: string;
	defaultValue?: string;
	/** Language the code highlights as (`html`, `ts`); one without a grammar draws plain. */
	language: string;
	/**
	 * Font size in pixels, applied when no ancestor sets `--ui-code-editor-font-size`.
	 * @default 15
	 */
	fontSize?: number;
	/**
	 * Lines the editor shows at least; it otherwise fills its container's height.
	 * @default 10
	 */
	rows?: number;
	/**
	 * What Tab inserts and Shift+Tab removes. Drawn on the root as `data-indent`, which a page
	 * may change on a mounted editor.
	 * @default 2
	 */
	indent?: CodeEditorIndent;
	/**
	 * How many characters wide a tab draws, and how many spaces Shift+Tab removes in place of
	 * one. Drawn on the root as `data-tab-size`, which a page may change on a mounted editor.
	 * @default 4
	 */
	tabSize?: number;
	/**
	 * Wraps long lines at the editor's width instead of scrolling sideways. Drawn on the root
	 * as `data-wrap`, which a page may add or remove on a mounted editor.
	 * @default false
	 */
	wrap?: boolean;
	/**
	 * Shows the line number gutter. Drawn on the root as `data-line-numbers="off"` when
	 * `false`, which a page may toggle on a mounted editor.
	 * @default true
	 */
	lineNumbers?: boolean;
	/** The `id` of a form elsewhere on the page the code posts with. */
	form?: string;
	required?: boolean;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
};

/**
 * Renders the editor. Without script it is a plain monospace textarea; once hydrated its
 * text turns transparent over the highlighted copy and the gutter numbers its lines, beside
 * the first row of a wrapped one. Tab and Shift+Tab indent; Escape then Tab leaves the field.
 *
 * @example
 * <label for="template">Template</label>
 * <CodeEditor id="template" name="body" language="html" defaultValue={page.body} indent="tab" tabSize={2} wrap />
 * <button type="button" commandfor="template" command={CODE_EDITOR_GO_TO_LINE} value="12:4">Line 12</button>
 */
export const CodeEditor: EntryComponent<CodeEditorProps> = clientEntry(
	"@sdxc/ui/app/code-editor#CodeEditor",
	function CodeEditor(handle) {
		return () => {
			let {
				language,
				defaultValue = "",
				fontSize = DEFAULT_FONT_SIZE,
				indent = DEFAULT_INDENT,
				tabSize = DEFAULT_TAB_SIZE,
				wrap = false,
				lineNumbers = true,
			} = handle.props;
			let rows = handle.props.rows ?? DEFAULT_ROWS;
			let padding = `${PADDING_BLOCK_EM}em ${CODE_EDITOR_PADDING_CH}ch`;
			let text = {
				margin: 0,
				border: 0,
				padding,
				fontFamily: "var(--ui-font-mono, ui-monospace, monospace)",
				fontSize: FONT_SIZE,
				fontVariantLigatures: "none",
				lineHeight: LINE_HEIGHT,
				letterSpacing: "normal",
				tabSize: "var(--code-editor-tab-size, 4)",
				whiteSpace: "pre",
				overflowWrap: "normal",
				textAlign: "start",
			} as const;

			return (
				<div
					data-slot="code-editor"
					data-indent={String(indent)}
					data-tab-size={String(tabSize)}
					data-wrap={wrap ? "" : undefined}
					data-line-numbers={lineNumbers ? undefined : "off"}
					style={{
						"--code-editor-font-size": `${fontSize}px`,
						"--code-editor-tab-size": String(indent === "tab" ? tabSize : indent),
						"--code-editor-digits": String(String(countLines(defaultValue)).length),
					}}
					mix={[
						codeEditor({ language }),
						grid(),
						overflow("hidden"),
						rounded("md"),
						border({ color: "neutral", width: 1 }),
						bg("neutral.bg-tint"),
						fg("neutral.fg-emphasis"),
						raw({
							fontSize: FONT_SIZE,
							lineHeight: LINE_HEIGHT,
							blockSize: "100%",
							inlineSize: "100%",
							minBlockSize: `calc(${rows} * 1lh + ${2 * PADDING_BLOCK_EM}em)`,
							gridTemplateColumns: "auto minmax(0, 1fr)",
							gridTemplateRows: "minmax(0, 1fr)",
							'&[data-line-numbers="off"]': { gridTemplateColumns: "minmax(0, 1fr)" },
							'&[data-line-numbers="off"] > [data-slot="code-editor-gutter"]': { display: "none" },
						}),
						when("&:has(textarea:focus-visible)", [
							outline({ color: "neutral.ring", offset: 0 }),
							border("neutral.border-strong"),
						]),
					]}
				>
					<div
						data-slot="code-editor-gutter"
						aria-hidden="true"
						mix={[
							overflow("hidden"),
							fg("neutral.fg-muted"),
							raw({
								...text,
								boxSizing: "border-box",
								inlineSize: `max(${CODE_EDITOR_GUTTER_CH}ch, calc(var(--code-editor-digits) * 1ch + ${2 * CODE_EDITOR_PADDING_CH}ch))`,
								textAlign: "end",
								userSelect: "none",
								borderInlineEnd: "1px solid var(--ui-neutral-border, currentColor)",
								visibility: "hidden",
								"[data-ready] > &": { visibility: "visible" },
							}),
						]}
					>
						<span
							data-slot="code-editor-numbers"
							mix={raw({ display: "block", "& > div": { minBlockSize: "1lh" } })}
						/>
					</div>
					<div
						data-slot="code-editor-field"
						mix={[
							grid(),
							relative(),
							overflow("hidden"),
							raw({ minBlockSize: 0, gridColumn: "-2" }),
						]}
					>
						<pre
							data-slot="code-editor-highlight"
							aria-hidden="true"
							mix={[
								overflow("hidden"),
								raw({
									...text,
									gridArea: "1 / 1",
									padding: 0,
									scrollbarGutter: "stable",
									pointerEvents: "none",
									visibility: "hidden",
									"[data-ready] &": { visibility: "visible" },
									"& > code": {
										display: "block",
										padding,
										font: "inherit",
										inlineSize: "max-content",
										minInlineSize: "100%",
									},
									"& > code > div": { minBlockSize: "1lh" },
									"[data-wrap] & > code": {
										inlineSize: "auto",
										whiteSpace: "pre-wrap",
										overflowWrap: "anywhere",
									},
									...codeTokenRules(),
								}),
							]}
						>
							<code />
						</pre>
						<textarea
							id={handle.props.id}
							name={handle.props.name}
							form={handle.props.form}
							rows={rows}
							required={handle.props.required}
							aria-label={handle.props["aria-label"]}
							aria-labelledby={handle.props["aria-labelledby"]}
							aria-describedby={handle.props["aria-describedby"]}
							defaultValue={defaultValue}
							spellcheck={false}
							autocapitalize="off"
							autocomplete="off"
							autocorrect="off"
							wrap={wrap ? "soft" : "off"}
							data-language={language}
							mix={raw({
								...text,
								gridArea: "1 / 1",
								display: "block",
								boxSizing: "border-box",
								inlineSize: "100%",
								blockSize: "100%",
								minBlockSize: 0,
								resize: "none",
								overflow: "auto",
								scrollbarGutter: "stable",
								"[data-wrap] &": {
									whiteSpace: "pre-wrap",
									overflowWrap: "anywhere",
									overflowX: "hidden",
								},
								color: "inherit",
								background: "transparent",
								caretColor: "var(--ui-neutral-fg-emphasis, CanvasText)",
								outline: "none",
								"[data-ready] &": { color: "transparent" },
								"[data-ready] &::selection": {
									color: "transparent",
									backgroundColor:
										"color-mix(in oklab, var(--ui-brand-fg, Highlight) 28%, transparent)",
								},
							})}
						/>
					</div>
				</div>
			);
		};
	},
);
