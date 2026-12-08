/**
 * Draws a code block as a `<pre>` with an optional header for the file path and
 * title an annotation wrote. Painted runs arrive as tokens and become spans a
 * stylesheet colours; plain source renders as the text it is. Painted lines draw one
 * row each, with their number, highlight and diff mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/* @jsxImportSource @remix-run/component */

import type { Handle } from "@remix-run/component";

import { css } from "@remix-run/component";

/**
 * Groups the code fence's types under the component name.
 */
export namespace Fence {
	/**
	 * One painted run of source. The shape is structural so a document painted
	 * elsewhere renders here without this package knowing who painted it.
	 */
	export interface Token {
		type: string;
		value: string;
	}

	/** One painted line, drawn as its own row when a block carries lines. */
	export interface Line {
		tokens: Token[];
		number?: number;
		highlighted?: boolean;
		diff?: "added" | "removed";
	}

	/**
	 * `content` is the source as written, drawn whenever `tokens` and `lines` are
	 * empty, so a document that was never painted still shows its code.
	 */
	export interface Props {
		tokens: Token[];
		lines?: Line[];
		content: string;
		language: string;
		path?: string;
		title?: string;
	}
}

/**
 * Renders a code block, headed by whatever metadata the fence carried.
 */
export function Fence({ props }: Handle<Fence.Props>) {
	let { tokens, lines = [], content, language, path, title } = props;
	let hasHeader = Boolean(path || title);

	return () => (
		<div>
			<pre
				className={`language-${language}`}
				mix={[
					css({
						overflowX: "auto",
						overflowY: "hidden",
						overscrollBehaviorX: "contain",
						overscrollBehaviorInline: "contain",
						borderRadius: "0.5rem",
						border: "1px solid var(--ui-neutral-border)",
						backgroundColor: "var(--ui-neutral-bg-tint)",
						padding: "1rem",
						fontSize: "0.875rem",
					}),
				]}
			>
				{hasHeader && (
					<header
						mix={[
							css({
								marginBottom: "0.75rem",
								borderBottom: "1px solid var(--ui-neutral-border)",
								paddingBottom: "0.5rem",
							}),
						]}
					>
						<div
							mix={[
								css({
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
									fontSize: "0.75rem",
									color: "var(--ui-neutral-fg-muted)",
								}),
							]}
						>
							{title && <span mix={[css({ fontWeight: 500 })]}>{title}</span>}
							{path && (
								<span
									mix={[
										css({
											color: "var(--highlight-comment)",
											fontFamily:
												'"Bradley Hand", "Segoe Print", "Comic Sans MS", "Apple Chancery", cursive',
											fontWeight: 500,
											fontSize: "1.1em",
										}),
									]}
								>
									// {path}
								</span>
							)}
						</div>
					</header>
				)}

				{lines.length > 0 ? (
					<code
						className={`language-${language}`}
						mix={[css({ display: "grid", minWidth: "max-content" })]}
					>
						{lines.map((line, index) => [
							index > 0 ? "\n" : null,
							<FenceLine key={index} line={line} />,
						])}
					</code>
				) : (
					<code className={`language-${language}`}>
						{tokens.length > 0 ? <FenceTokens tokens={tokens} /> : content}
					</code>
				)}
			</pre>
		</div>
	);
}

/**
 * One row of a block painted line by line. The number is drawn by CSS from `data-line`,
 * and the newlines sit between rows, where the grid lays out nothing but a copy keeps them.
 */
function FenceLine(handle: Handle<{ line: Fence.Line }>) {
	return () => {
		let { line } = handle.props;
		return (
			<span
				data-line={line.number}
				data-highlighted={line.highlighted ? "" : undefined}
				data-diff={line.diff}
				mix={[
					css({
						paddingInline: "1rem",
						marginInline: "-1rem",
						"&[data-line]::before": {
							content: "attr(data-line)",
							display: "inline-block",
							minWidth: "2ch",
							marginRight: "1.5ch",
							textAlign: "right",
							color: "var(--highlight-comment)",
							userSelect: "none",
						},
						"&[data-highlighted]": {
							backgroundColor:
								"color-mix(in srgb, var(--highlight-function, #8250df) 12%, transparent)",
						},
						"&[data-diff='added']": {
							backgroundColor:
								"color-mix(in srgb, var(--highlight-inserted, #1a7f37) 15%, transparent)",
						},
						"&[data-diff='removed']": {
							backgroundColor:
								"color-mix(in srgb, var(--highlight-deleted, #cf222e) 15%, transparent)",
						},
					}),
				]}
			>
				<FenceTokens tokens={line.tokens} />
			</span>
		);
	};
}

/** Painted runs as text and the `token` spans a stylesheet colours. */
function FenceTokens(handle: Handle<{ tokens: Fence.Token[] }>) {
	return () =>
		handle.props.tokens.map((token, index) =>
			token.type === "plain" ? (
				token.value
			) : (
				<span key={index} className={`token ${token.type}`}>
					{token.value}
				</span>
			),
		);
}
