/**
 * A mono panel for install samples, CLI output, or code snippets on a landing, built from
 * parts: a header with a title or file tabs and actions, then a body or one panel per file,
 * highlighted, numbered, and switched through a radio group alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";
import type { Token } from "@sdxc/highlight";

import { tokenize } from "@sdxc/highlight";
import { visuallyHidden } from "@sdxc/u/a11y";
import { border, fg } from "@sdxc/u/color";
import { raw, mergeMix } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { overflowX } from "@sdxc/u/overflow";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";

import { landingSurface } from "../styles/landing.js";

/** Corner radius of a framed window or panel; a page sets `--ui-landing-radius-frame` once. */
const FRAME_RADIUS = "var(--ui-landing-radius-frame, 0.75rem)";

/** Panel chrome {@link CodeStage} applies when `variant` is omitted. */
const DEFAULT_VARIANT: CodeStage.Variant = "code";

/** Light ink a slab sets its code in, readable on the slab in both schemes. */
const SLAB_INK = "oklch(0.93 0 0)";

/** Header text and rules on the dark terminal panel, derived from the page canvas. */
const TERMINAL_MUTED = "color-mix(in oklab, Canvas 70%, transparent)";

/**
 * Inline start of the code, shared by the body's padding and the header's, so a
 * title or tab strip starts on the code's column.
 */
const INSET = "var(--ui-code-stage-inset, 1rem)";

/** Fixed header height, the same in every variant so stacked stages line up. */
const HEADER_HEIGHT = "2.5rem";

/** Size and leading the code is set at; the slab keeps its 24px rhythm. */
const CODE_FONT_SIZE = "0.8125rem";

/** The gutter's share of the line ink: 60% reads at 4.5:1 or better on every panel. */
const GUTTER_INK = "color-mix(in oklab, currentColor 60%, transparent)";

/**
 * Token colors as `[light, dark]` pairs, the light and dark GitHub palettes the
 * shared highlight stylesheet ships, used when no page palette declares the
 * matching `--highlight-*` property.
 */
const TOKEN_PALETTE: Record<Exclude<Token.Type, "plain">, readonly [string, string]> = {
	comment: ["#6a737d", "#8b949e"],
	keyword: ["#d73a49", "#ff7b72"],
	operator: ["#d73a49", "#ff7b72"],
	string: ["#032f62", "#a5d6ff"],
	builtin: ["#032f62", "#a5d6ff"],
	"attr-name": ["#032f62", "#a5d6ff"],
	"attr-value": ["#032f62", "#a5d6ff"],
	number: ["#005cc5", "#79c0ff"],
	boolean: ["#005cc5", "#79c0ff"],
	constant: ["#005cc5", "#79c0ff"],
	property: ["#005cc5", "#79c0ff"],
	tag: ["#005cc5", "#79c0ff"],
	function: ["#6f42c1", "#d2a8ff"],
	"class-name": ["#6f42c1", "#d2a8ff"],
	regex: ["#e36209", "#ffa657"],
	variable: ["#e36209", "#ffa657"],
	punctuation: ["#24292f", "#e6edf3"],
	inserted: ["#22863a", "#7ee787"],
	deleted: ["#b31d28", "#ffa198"],
};

/**
 * The slab is dark in both schemes, so it re-points every token property at the
 * dark palette, whatever the page's palette declares for its own scheme.
 */
const SLAB_TOKENS = Object.fromEntries(
	Object.entries(TOKEN_PALETTE).map(([type, [, dark]]) => [`--highlight-${type}`, dark]),
);

/**
 * The terminal panel inverts the page's scheme, so each token property takes the
 * palette of the opposite scheme.
 */
const TERMINAL_TOKENS = Object.fromEntries(
	Object.entries(TOKEN_PALETTE).map(([type, [light, dark]]) => [
		`--highlight-${type}`,
		`light-dark(${dark}, ${light})`,
	]),
);

/**
 * Prop types for {@link CodeStage}.
 */
export namespace CodeStage {
	/**
	 * Surface treatment: a raised code card, a darker terminal panel, or a slab
	 * that stays dark in both schemes and holds a translucent code sheet.
	 */
	export type Variant = "code" | "terminal" | "slab";

	/**
	 * Props accepted by {@link CodeStage}.
	 */
	export interface Props extends TagProps<"div"> {
		/** Surface treatment. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/**
		 * Highlights string content as this language (any name or alias
		 * `@sdxc/highlight` resolves). Element children render as given.
		 */
		language?: string;
		/**
		 * Numbers each line in a gutter beside the code. Numbering reads lines from
		 * a string; any other content renders unnumbered.
		 */
		lineNumbers?: boolean;
		/** Radio group name for file tabs; defaults to an id unique to this stage. */
		name?: string;
		/** {@link CodeStage.Header} and a {@link CodeStage.Body}, or tabs with {@link CodeStage.Panels}. */
		children?: RemixNode;
	}

	/** What {@link CodeStage} resolves once for every part. */
	export interface Context {
		variant: Variant;
		language?: string;
		lineNumbers: boolean;
		/** The radio group name tying each tab to its panel. */
		name: string;
	}

	/** Every native `<pre>` attribute; a string child highlights and numbers. */
	export interface BodyProps extends TagProps<"pre"> {}

	/** Every native `<label>` attribute, plus which panel it shows. */
	export interface TabProps extends TagProps<"label"> {
		/** Matches the {@link CodeStage.Panel} this tab reveals. */
		value: string;
		/** Selects this tab on first render; give it to exactly one tab. */
		defaultChecked?: boolean;
	}

	/** Every native `<pre>` attribute, plus which tab shows it and how it highlights. */
	export interface PanelProps extends TagProps<"pre"> {
		/** Matches the {@link CodeStage.Tab} that reveals this panel. */
		value: string;
		/** Language this file highlights as; falls back to the stage's `language`. */
		language?: string;
	}
}

/** Selects the header's file tab strip. */
const TABS = '[data-code-stage-part="tabs"]';

/** Gutter digit counts a numbered body declares, which the host mirrors for the header title. */
const GUTTER_DIGITS = [2, 3, 4, 5] as const;

/**
 * Content ready to place in a `pre`, with the line count when it was numbered.
 */
interface Painted {
	nodes: RemixNode;
	lineCount: number | null;
}

/**
 * The stage's surface: it lays out a header and a mono body that keeps every line intact and
 * scrolls sideways inside the panel when a line outgrows it. The stage takes its content's
 * height, so beside taller copy it sits at the top.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the stage's markup.
 * @example
 * <CodeStage>
 * 	<CodeStage.Header>
 * 		<CodeStage.Title>install.sh</CodeStage.Title>
 * 		<CodeStage.Actions>{copyControl}</CodeStage.Actions>
 * 	</CodeStage.Header>
 * 	<CodeStage.Body>bun add @sdxc/ui</CodeStage.Body>
 * </CodeStage>
 * @example
 * <CodeStage variant="slab" language="ts" lineNumbers>
 * 	<CodeStage.Body>{snippet}</CodeStage.Body>
 * </CodeStage>
 */
export function CodeStage(handle: Handle<CodeStage.Props, CodeStage.Context>) {
	return () => {
		let { children, language, lineNumbers, mix, name, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		handle.context.set({
			variant: resolvedVariant,
			language,
			lineNumbers: lineNumbers === true,
			name: name ?? `code-stage-${handle.id}`,
		});

		return (
			<div
				{...rest}
				data-slot="code-stage"
				data-variant={resolvedVariant}
				mix={mergeMix(
					[
						vstack({ gap: 0, align: "stretch" }),
						raw({ minInlineSize: 0, maxInlineSize: "100%", blockSize: "fit-content" }),
						hostSurface(resolvedVariant),
						GUTTER_DIGITS.map((digits) =>
							when(
								`&:has(> [data-code-stage-part="body"][data-gutter-digits="${digits}"])`,
								raw(gutterProperty(digits)),
							),
						),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}

/**
 * Reads the stage's context, falling back to the defaults the root uses so a part rendered
 * alone still draws.
 */
function stageContext(handle: Handle<object>): CodeStage.Context {
	let context = handle.context.get(CodeStage) as CodeStage.Context | undefined;
	return context ?? { variant: DEFAULT_VARIANT, lineNumbers: false, name: "code-stage" };
}

/**
 * The 40px title bar, ruled under on every panel but an untabbed slab and tinted on a card
 * when it holds tabs. It spreads a title or tab strip and {@link CodeStage.Actions} apart.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar.
 * @example
 * <CodeStage.Header>
 * 	<CodeStage.Title>install.sh</CodeStage.Title>
 * </CodeStage.Header>
 */
CodeStage.Header = function CodeStageHeader(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { variant } = stageContext(handle);
		return (
			<div
				{...rest}
				data-slot="code-stage-header"
				data-code-stage-part="header"
				mix={mergeMix([headerChrome(variant)], mix)}
			/>
		);
	};
};

/**
 * The header's title or path at 12px in the muted ink of its variant, a step below the 13px
 * code so the code reads first. Over a numbered body a gutter-wide lead starts it on the
 * code's column.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the title.
 * @example <CodeStage.Title>worker.ts</CodeStage.Title>
 */
CodeStage.Title = function CodeStageTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { variant } = stageContext(handle);
		return (
			<span
				{...rest}
				data-slot="code-stage-title"
				mix={mergeMix(
					[
						font("mono"),
						text("xs"),
						weight("medium"),
						raw({ minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis" }),
						variant === "code"
							? fg("neutral")
							: raw({ color: variant === "slab" ? "rgb(255 255 255 / 0.6)" : TERMINAL_MUTED }),
						raw({
							"&::before": {
								content: '""',
								display: "inline-block",
								fontSize: CODE_FONT_SIZE,
								inlineSize: "var(--ui-code-stage-gutter, 0px)",
							},
						}),
					],
					mix,
				)}
			>
				{children}
			</span>
		);
	};
};

/**
 * The header's trailing controls, such as a copy button, pinned to its end whether or not a
 * title or tab strip comes first.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the group.
 * @example <CodeStage.Actions>{copyControl}</CodeStage.Actions>
 */
CodeStage.Actions = function CodeStageActions(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="code-stage-actions"
				mix={mergeMix(
					[hstack({ gap: 2, align: "center" }), raw({ marginInlineStart: "auto", flexShrink: 0 })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The mono body of an untabbed stage. A string child highlights in the stage's `language`
 * and, with `lineNumbers`, numbers into a gutter the header title lines up with.
 *
 * @param handle Runtime handle carrying the host `<pre>`'s props.
 * @returns The render function producing the body.
 * @example <CodeStage.Body>bun add @sdxc/ui</CodeStage.Body>
 */
CodeStage.Body = function CodeStageBody(handle: Handle<CodeStage.BodyProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { language, lineNumbers, variant } = stageContext(handle);
		let painted = paint(children, language, lineNumbers);
		return (
			<CodeBody
				{...rest}
				variant={variant}
				lineCount={painted.lineCount}
				data-slot="code-stage-body"
				data-code-stage-part="body"
				data-gutter-digits={painted.lineCount ? gutterDigits(painted.lineCount) : undefined}
				mix={mergeMix([painted.lineCount ? raw(gutterProperty(painted.lineCount)) : []], mix)}
			>
				{painted.nodes}
			</CodeBody>
		);
	};
};

/**
 * The header's strip of file tabs, which tints a card's header and starts the first tab on
 * the code's column.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the strip.
 * @example
 * <CodeStage.Tabs>
 * 	<CodeStage.Tab value="worker" defaultChecked>worker.ts</CodeStage.Tab>
 * </CodeStage.Tabs>
 */
CodeStage.Tabs = function CodeStageTabs(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="code-stage-tabs"
				data-code-stage-part="tabs"
				mix={mergeMix([hstack({ gap: 1, align: "center" })], mix)}
			/>
		);
	};
};

/**
 * One file tab: a visually hidden radio and the label that selects it. The label lifts onto
 * the raised surface while its radio is checked, and the {@link CodeStage.Panel} with the
 * same `value` reveals through the stage's `:has()` rule. An icon written before the file
 * name sits beside it.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the radio and its label.
 * @example <CodeStage.Tab value="worker" defaultChecked>worker.ts</CodeStage.Tab>
 */
CodeStage.Tab = function CodeStageTab(handle: Handle<CodeStage.TabProps>) {
	return () => {
		let { defaultChecked, mix, value, ...rest } = handle.props;
		let { name, variant } = stageContext(handle);
		let isCode = variant === "code";
		let inputId = tabInputId(name, value);
		return (
			<>
				<input
					type="radio"
					name={name}
					id={inputId}
					value={value}
					defaultChecked={defaultChecked}
					mix={[visuallyHidden()]}
				/>
				<label
					{...rest}
					htmlFor={inputId}
					data-slot="code-stage-tab"
					mix={mergeMix(
						[
							raw({
								display: "inline-flex",
								alignItems: "center",
								gap: "0.375rem",
								paddingBlock: "0.25rem",
								paddingInline: "0.625rem",
								borderRadius: "0.375rem",
								fontSize: "0.875rem",
								lineHeight: "1.25rem",
								fontWeight: 500,
								cursor: "pointer",
								whiteSpace: "nowrap",
								color: isCode
									? "var(--ui-neutral-fg, color-mix(in oklab, currentColor 70%, transparent))"
									: "color-mix(in oklab, currentColor 70%, transparent)",
							}),
							when(
								":is(input:checked) + &",
								raw(
									isCode
										? {
												backgroundColor: "var(--ui-surface-raised, Canvas)",
												boxShadow:
													"0 0 0 1px var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))",
												color: "var(--ui-neutral-fg-emphasis, CanvasText)",
											}
										: {
												backgroundColor: "color-mix(in oklab, currentColor 14%, transparent)",
												color: "inherit",
											},
								),
							),
							when(
								":is(input:focus-visible) + &",
								raw({
									outline: "2px solid var(--ui-brand-ring, Highlight)",
									outlineOffset: "-2px",
								}),
							),
						],
						mix,
					)}
				/>
			</>
		);
	};
};

/**
 * The stacked panels of a tabbed stage, all in one grid cell so the stage keeps the tallest
 * file's height while tabs switch.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the stack.
 * @example
 * <CodeStage.Panels>
 * 	<CodeStage.Panel value="worker" language="ts">{worker}</CodeStage.Panel>
 * </CodeStage.Panels>
 */
CodeStage.Panels = function CodeStagePanels(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="code-stage-panels"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)",
							minInlineSize: 0,
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One file's source, shown while the {@link CodeStage.Tab} with the same `value` is checked
 * and hidden but still sized otherwise. A string child highlights and numbers like a body.
 *
 * @param handle Runtime handle carrying the host `<pre>`'s props.
 * @returns The render function producing the panel.
 * @example <CodeStage.Panel value="worker" language="ts">{worker}</CodeStage.Panel>
 */
CodeStage.Panel = function CodeStagePanel(handle: Handle<CodeStage.PanelProps>) {
	return () => {
		let { children, language, mix, value, ...rest } = handle.props;
		let context = stageContext(handle);
		let painted = paint(children, language ?? context.language, context.lineNumbers);
		let inputId = tabInputId(context.name, value);
		return (
			<CodeBody
				{...rest}
				variant={context.variant}
				lineCount={painted.lineCount}
				data-slot="code-stage-panel"
				mix={mergeMix(
					[
						raw({ gridArea: "1 / 1", visibility: "hidden" }),
						when(
							`:is([data-slot="code-stage"]:has([id="${inputId}"]:checked)) &`,
							raw({ visibility: "visible" }),
						),
						painted.lineCount ? raw(gutterProperty(painted.lineCount)) : [],
					],
					mix,
				)}
			>
				{painted.nodes}
			</CodeBody>
		);
	};
};

/** The id of the radio behind the tab with `value` in the group `name`. */
function tabInputId(name: string, value: string) {
	return `${name}-tab-${value}`;
}

/**
 * Props accepted by {@link CodeBody}.
 */
interface CodeBodyProps extends TagProps<"pre"> {
	variant: CodeStage.Variant;
	lineCount: number | null;
}

/**
 * The mono `pre` one file renders into: it scrolls sideways inside the panel and,
 * when numbered, counts each `[data-line]` into a gutter whose numbers sit at
 * 60% ink behind a hairline.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the `pre`.
 */
function CodeBody(handle: Handle<CodeBodyProps>) {
	return () => {
		let { children, lineCount, mix, variant, ...rest } = handle.props;
		let numbered = lineCount !== null;
		return (
			<pre
				{...rest}
				data-line-numbers={numbered ? "true" : undefined}
				mix={mergeMix(
					[
						m(0),
						raw({ paddingBlock: "1rem", paddingInline: `${INSET} 1rem`, minInlineSize: 0 }),
						font("mono"),
						overflowX("auto"),
						bodySurface(variant),
						numbered ? gutterRules(variant) : [],
					],
					mix,
				)}
			>
				{children}
			</pre>
		);
	};
}

/**
 * The gutter width a numbered body declares: digits for the longest number plus
 * 1ch of padding, the 1px hairline and 1ch before the code. Resolved in the mono
 * face wherever it is read, so the header can start its title on the code column.
 *
 * @param lineCount Lines the body numbers; 10 or more widens every number alike.
 * @returns The custom property declaration.
 */
function gutterProperty(lineCount: number) {
	return { "--ui-code-stage-gutter": `calc(${gutterDigits(lineCount)}ch + 2ch + 1px)` };
}

/** Digits the gutter reserves for `lineCount` lines: never fewer than two. */
function gutterDigits(lineCount: number) {
	return Math.max(2, String(lineCount).length);
}

/**
 * Counter rules for a numbered body. Each line's number is an inline-block of its
 * own and the code an inline-block beside it, so tab stops count from the code
 * column and a leading tab indents a full tab width.
 *
 * @param variant Resolved surface treatment, which picks the hairline.
 * @returns The mixins the numbered `pre` applies.
 */
function gutterRules(variant: CodeStage.Variant) {
	return [
		raw({ counterReset: "line" }),
		when("& > [data-line]", raw({ counterIncrement: "line" })),
		when("& > [data-line] > [data-code]", raw({ display: "inline-block", verticalAlign: "top" })),
		when(
			"& > [data-line]::before",
			raw({
				content: "counter(line)",
				display: "inline-block",
				verticalAlign: "top",
				boxSizing: "content-box",
				inlineSize: "calc(var(--ui-code-stage-gutter) - 2ch - 1px)",
				paddingInlineEnd: "1ch",
				marginInlineEnd: "1ch",
				borderInlineEnd: `1px solid ${
					variant === "code"
						? "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))"
						: "color-mix(in oklab, currentColor 18%, transparent)"
				}`,
				textAlign: "end",
				color: GUTTER_INK,
				userSelect: "none",
			}),
		),
	];
}

/**
 * The header's chrome for a variant: one 40px height with symmetric block padding so its
 * content centres, the code's inline start, and a rule under it on every panel but an
 * untabbed slab. Holding a tab strip pulls the inset in by a tab's padding and tints a card.
 *
 * @param variant Resolved surface treatment.
 * @returns The mixins the header applies.
 */
function headerChrome(variant: CodeStage.Variant) {
	let rule =
		variant === "code"
			? "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))"
			: "color-mix(in oklab, currentColor 18%, transparent)";
	let withTabs = `&:has(> ${TABS})`;
	return [
		hstack({ gap: 2, align: "center", justify: "between" }),
		raw({
			boxSizing: "border-box",
			blockSize: HEADER_HEIGHT,
			flexShrink: 0,
			paddingBlock: 0,
			paddingInline: `${INSET} 0.5rem`,
			minInlineSize: 0,
		}),
		when(withTabs, raw({ paddingInline: `calc(${INSET} - 0.625rem) 0.5rem` })),
		variant === "slab"
			? when(withTabs, raw({ borderBlockEnd: `1px solid ${rule}` }))
			: raw({ borderBlockEnd: `1px solid ${rule}` }),
		variant === "code"
			? when(
					withTabs,
					raw({
						backgroundColor: "color-mix(in oklch, CanvasText 3%, transparent)",
						borderStartStartRadius: "inherit",
						borderStartEndRadius: "inherit",
					}),
				)
			: [],
	];
}

/**
 * The host's surface for a variant, emitted as one rule so no two mixins race
 * for the same property: the raised landing surface for `code`, a bordered
 * dark panel for `terminal`, and a 4px-padded slab dark in both schemes. The
 * dark panels re-point the token colors at the palette that reads on them.
 *
 * @param variant Resolved surface treatment.
 * @returns The mixins the host applies.
 */
function hostSurface(variant: CodeStage.Variant) {
	if (variant === "terminal") {
		return [
			raw({ borderRadius: FRAME_RADIUS }),
			border({ color: "neutral", width: 1, style: "solid" }),
			raw({
				...TERMINAL_TOKENS,
				backgroundColor: "color-mix(in oklab, CanvasText 92%, Canvas)",
				color: "Canvas",
			}),
		];
	}
	if (variant === "slab") {
		return [
			raw({
				...SLAB_TOKENS,
				padding: "4px",
				borderRadius: FRAME_RADIUS,
				backgroundColor: "oklch(0.18 0.005 260)",
				color: SLAB_INK,
				colorScheme: "dark",
			}),
		];
	}
	return [landingSurface()];
}

/**
 * The `pre`'s type, ink and sheet for a variant. Every variant keeps lines
 * whole (`white-space: pre`) and scrolls sideways; code and terminal set 13px at
 * 1.6, and the slab's white/8 sheet inside a white/10 ring sets 13px on 24px.
 *
 * @param variant Resolved surface treatment.
 * @returns The mixin the `pre` applies.
 */
function bodySurface(variant: CodeStage.Variant) {
	let common = { overscrollBehaviorInline: "contain", whiteSpace: "pre", tabSize: "4" };

	if (variant === "slab") {
		return raw({
			...common,
			fontSize: CODE_FONT_SIZE,
			lineHeight: "1.5rem",
			color: SLAB_INK,
			backgroundColor: "rgb(255 255 255 / 0.08)",
			boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.1)",
			borderRadius: `calc(${FRAME_RADIUS} - 4px)`,
		});
	}
	return raw({
		...common,
		fontSize: CODE_FONT_SIZE,
		lineHeight: 1.6,
		color: variant === "terminal" ? "Canvas" : "var(--ui-neutral-fg-emphasis, CanvasText)",
	});
}

/**
 * Turns a stage's content into `pre` children: a string highlights when a
 * language is named and, when numbered, splits into one `[data-line]` per line
 * holding that line's tokens. Newlines stay between the lines so copied text
 * keeps its shape, and a single trailing newline never numbers an empty line.
 *
 * @param content The stage's or tab's content.
 * @param language Language to highlight as, if any.
 * @param lineNumbers Whether to number the lines.
 * @returns The children to render and how many lines were numbered.
 */
function paint(content: RemixNode, language: string | undefined, lineNumbers: boolean): Painted {
	let source = textOf(content);
	if (source === null) return { nodes: content, lineCount: null };
	if (!lineNumbers) {
		return { nodes: language ? renderRuns(tokenize(source, language)) : content, lineCount: null };
	}

	let trimmed = source.replace(/\r?\n$/, "");
	let runs = language ? tokenize(trimmed, language) : [{ type: "plain" as const, value: trimmed }];
	let lines = splitLines(runs);
	let nodes: RemixNode[] = [];
	for (let [index, line] of lines.entries()) {
		if (index > 0) nodes.push("\n");
		nodes.push(
			<span data-line="">
				<span data-code="">{renderRuns(line)}</span>
			</span>,
		);
	}
	return { nodes, lineCount: lines.length };
}

/**
 * Splits tokens at newlines so each line owns its tokens; a token spanning lines
 * (a block comment, a template literal) becomes one token per line, same type.
 *
 * @param runs Tokens covering the source once, in order.
 * @returns One token list per source line.
 */
function splitLines(runs: Token[]): Token[][] {
	let lines: Token[][] = [[]];
	for (let run of runs) {
		for (let [index, piece] of run.value.split(/\r?\n/).entries()) {
			if (index > 0) lines.push([]);
			if (piece.length > 0) lines[lines.length - 1]?.push({ type: run.type, value: piece });
		}
	}
	return lines;
}

/**
 * Renders tokens as text and `span.token.<type>` elements, the class contract the
 * shared highlight stylesheet colors. Each span also carries its color as
 * `var(--highlight-<type>)` with a scheme-aware fallback, so code reads in color
 * on a page that never loaded that stylesheet.
 *
 * @param runs Tokens to render.
 * @returns The rendered nodes.
 */
function renderRuns(runs: Token[]): RemixNode[] {
	return runs.map((run) => {
		if (run.type === "plain") return run.value;
		let [light, dark] = TOKEN_PALETTE[run.type];
		return (
			<span
				className={`token ${run.type}`}
				mix={[raw({ color: `var(--highlight-${run.type}, light-dark(${light}, ${dark}))` })]}
			>
				{run.value}
			</span>
		);
	});
}

/**
 * Reads children as plain text: a string, or an array made only of strings
 * (what JSX produces for adjacent text and string expressions).
 *
 * @param children The stage's children.
 * @returns The joined text, or `null` when any child is an element.
 */
function textOf(children: RemixNode): string | null {
	if (typeof children === "string") return children;
	if (Array.isArray(children) && children.every((child) => typeof child === "string")) {
		return children.join("");
	}
	return null;
}

/**
 * Alias for {@link CodeStage} with terminal chrome — same props, same host.
 * Prefer this name when the sample is a shell session rather than a file.
 */
export const TerminalPanel = CodeStage;
