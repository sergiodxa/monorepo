/**
 * How a code card sets its source: the `<pre>` scrolling sideways in the mono face, each
 * `[data-line]` a row as wide as the longest, and highlighted, added and removed lines tinted
 * with a bar. Shared by the card that shows code and any editor that draws the same lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { UtilityMixin } from "@sdxc/u";

import { raw } from "@sdxc/u/general";

/** Inline padding of every line, which a marked line splits between its bar and its text. */
const LINE_INSET = "1rem";

/** Width of the bar a marked line draws on its inline-start edge. */
const MARK_BAR = "2px";

/** Space between a line number and its code. */
const GUTTER_GAP = "1.5ch";

/** Options for {@link codeBlockText}. */
export interface CodeBlockTextOptions {
	/** Numbers each line in a gutter. */
	lineNumbers?: boolean;
	/**
	 * Digits the widest line number needs.
	 * @default 2
	 */
	digits?: number;
	/** What a shell block draws before a `[data-prompt]` line, outside the copied text. */
	prompt?: string;
}

/**
 * Sets the `pre > code` inside the host: lines in a grid, so a tint runs the full scroll width
 * and the newlines between lines leave layout while staying in the copied text. A line ends on
 * `--ui-code-block-line-end`, and its number sits in its padding, so tabs count from the code.
 *
 * @example <figure mix={codeBlockText()}><pre><code><span data-line="" data-mark="add">…</span></code></pre></figure>
 */
export function codeBlockText<Node extends Element = Element>(
	options: CodeBlockTextOptions = {},
): UtilityMixin<Node> {
	let { lineNumbers = false, digits = 2, prompt = "$ " } = options;
	let textInset = lineNumbers ? `${LINE_INSET} + ${digits}ch + ${GUTTER_GAP}` : LINE_INSET;
	let tint = (tone: string) => `color-mix(in oklab, var(--ui-${tone}-fg) 12%, transparent)`;

	return raw<Node>({
		"& pre": {
			margin: 0,
			overflowX: "auto",
			color: "var(--ui-neutral-fg-emphasis)",
			fontFamily: "var(--ui-font-mono, ui-monospace, SFMono-Regular, monospace)",
			paddingBlock: "0.875rem",
			paddingInline: 0,
			border: 0,
			borderRadius: 0,
			background: "transparent",
			fontSize: "0.8125rem",
			lineHeight: 1.7,
			whiteSpace: "pre",
			tabSize: 4,
			overscrollBehaviorInline: "contain",
		},
		"& pre > code": {
			display: "grid",
			minInlineSize: "100%",
			inlineSize: "max-content",
			counterReset: "line",
			font: "inherit",
			background: "transparent",
			padding: 0,
		},
		"& pre > code > [data-line]": {
			position: "relative",
			minBlockSize: "1lh",
			paddingInlineStart: `calc(${textInset})`,
			paddingInlineEnd: `var(--ui-code-block-line-end, ${LINE_INSET})`,
			counterIncrement: "line",
		},
		"& pre > code > [data-mark]": {
			paddingInlineStart: `calc(${textInset} - ${MARK_BAR})`,
			borderInlineStartWidth: MARK_BAR,
			borderInlineStartStyle: "solid",
		},
		'& pre > code > [data-mark="highlight"]': {
			backgroundColor: tint("brand"),
			borderInlineStartColor: "var(--ui-brand-fg)",
		},
		'& pre > code > [data-mark="add"]': {
			backgroundColor: tint("success"),
			borderInlineStartColor: "var(--ui-success-fg)",
		},
		'& pre > code > [data-mark="remove"]': {
			backgroundColor: tint("danger"),
			borderInlineStartColor: "var(--ui-danger-fg)",
		},
		'& pre > code > [data-mark="add"]::after, & pre > code > [data-mark="remove"]::after': {
			position: "absolute",
			insetBlockStart: 0,
			insetInlineStart: "0.3rem",
			userSelect: "none",
			color: "var(--ui-neutral-fg-muted)",
		},
		'& pre > code > [data-mark="add"]::after': { content: '"+"' },
		'& pre > code > [data-mark="remove"]::after': { content: '"-"' },
		"& pre > code > [data-output]": { color: "var(--ui-neutral-fg-muted)" },
		"& pre [data-prompt]::before": {
			content: `"${prompt}"`,
			userSelect: "none",
			color: "var(--ui-neutral-fg-muted)",
		},
		...(lineNumbers
			? {
					"& pre > code > [data-line]::before": {
						content: "counter(line)",
						position: "absolute",
						insetBlockStart: 0,
						insetInlineStart: LINE_INSET,
						inlineSize: `${digits}ch`,
						textAlign: "end",
						userSelect: "none",
						color: "var(--ui-neutral-fg-muted)",
					},
					"& pre > code > [data-mark]::before": {
						insetInlineStart: `calc(${LINE_INSET} - ${MARK_BAR})`,
					},
				}
			: {}),
	});
}
