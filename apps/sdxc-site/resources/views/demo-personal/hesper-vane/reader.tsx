/**
 * The serial reader's parts: a scroll-driven progress rule, the reader's place among a story's
 * chapters, a contents list grouped into parts, the settings form that sets size, measure,
 * paper and face, and the bookmark form. Each works as plain HTML; CSS adds the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { animation } from "@sdxc/u/animation";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { supports } from "@sdxc/u/responsive";
import { has, hover, when } from "@sdxc/u/state";

import type { ReaderPrefs } from "~/resources/views/demo-personal/hesper-vane/theme";

import { focusRing, quietLink, smallCaps } from "~/resources/views/demo-personal/hesper-vane/frame";
import { MEASURES, SIZES } from "~/resources/views/demo-personal/hesper-vane/theme";

/**
 * A hairline of cinnabar across the top of the window that fills as the page scrolls. It runs
 * on the browser's scroll timeline, so it costs no script and stays hidden where unsupported.
 */
export function ReadingProgress() {
	return () => (
		<div
			aria-hidden="true"
			data-slot="hesper-vane-progress"
			mix={[
				raw({
					display: "none",
					position: "fixed",
					insetBlockStart: "0",
					insetInline: "0",
					blockSize: "3px",
					backgroundColor: "var(--hv-accent)",
					transformOrigin: "0 50%",
					zIndex: "20",
				}),
				supports("(animation-timeline: scroll())", [
					raw({ display: "block" }),
					animation("hv-reading-progress", {
						keyframes: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
						duration: "auto",
						easing: "linear",
						fillMode: "both",
						timeline: "scroll(root block)",
					}),
				]),
			]}
		/>
	);
}

namespace StoryPosition {
	export interface Props {
		/** The chapter being read, counted from 1 in reading order. */
		current: number;
		total: number;
		/** What the count is of: "chapters", "letters". */
		noun?: string;
		children: RemixNode;
	}

	export interface StepProps {
		href: string;
		/** The chapter's label and title, as the step's accessible name. */
		label: string;
		current?: boolean;
		/** Marks a chapter before the reader's, which the track fills in. */
		read?: boolean;
	}
}

/**
 * Where the reader is in the story: "4 of 7" over a track of every chapter, each step a link,
 * the ones behind the reader filled. Steps follow reading order, never publication order.
 */
export function StoryPosition(handle: Handle<StoryPosition.Props>) {
	return () => {
		let { children, current, noun = "pieces", total } = handle.props;
		return (
			<nav
				aria-label="Your place in the story"
				data-slot="hesper-vane-position"
				mix={[vstack({ gap: 2, align: "stretch" })]}
			>
				<p
					mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-soft)", fontSize: "0.9375rem" })]}
				>
					{current} of {total} {noun}, in reading order
				</p>
				<ol
					mix={[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0",
							display: "grid",
							gridAutoFlow: "column",
							gridAutoColumns: "1fr",
							gap: "3px",
						}),
					]}
				>
					{children}
				</ol>
			</nav>
		);
	};
}

/** One chapter on the track: a short bar that is a link, filled when read, inked when current. */
StoryPosition.Step = function StoryPositionStep(handle: Handle<StoryPosition.StepProps>) {
	return () => {
		let { current = false, href, label, read = false } = handle.props;
		let fill = stepFill(current, read);
		return (
			<li>
				<a
					href={href}
					aria-label={label}
					aria-current={current ? "step" : undefined}
					title={label}
					mix={[
						raw({ display: "block", paddingBlock: "0.5rem" }),
						focusRing(),
						when(
							"& > span",
							raw({ display: "block", blockSize: current ? "4px" : "2px", backgroundColor: fill }),
						),
						hover(when("& > span", raw({ backgroundColor: "var(--hv-accent)" }))),
					]}
				>
					<span />
				</a>
			</li>
		);
	};
};

/** The colour a step's bar takes: ink for the chapter open, cinnabar behind it, rule ahead. */
function stepFill(current: boolean, read: boolean): string {
	if (current) return "var(--hv-ink)";
	if (read) return "color-mix(in oklch, var(--hv-accent) 70%, var(--hv-paper))";
	return "var(--hv-rule)";
}

namespace ChapterIndex {
	export interface Props {
		children: RemixNode;
		/** A `data-slot` for the case study to point at. */
		slot?: string;
	}

	export interface PartProps {
		/** "Part One", "Volume One". */
		label: string;
		title: string;
		children: RemixNode;
	}

	export interface EntryProps {
		href?: string;
		/** "Chapter One", "Interlude". */
		label: string;
		title: string;
		/** The line at the entry's end: a date, a word count. */
		meta?: RemixNode;
		/** A sentence under the entry, such as why it sits where it does. */
		note?: RemixNode;
		/** Marks the chapter the reader's bookmark is at. */
		marked?: boolean;
		/** Sets the entry apart, as an interlude or a chapter still to come. */
		tone?: "default" | "aside" | "forthcoming";
	}
}

/** A story's contents, as a printed book sets them: parts as headings, chapters ruled under. */
export function ChapterIndex(handle: Handle<ChapterIndex.Props>) {
	return () => (
		<div data-slot={handle.props.slot} mix={[vstack({ gap: 8, align: "stretch" })]}>
			{handle.props.children}
		</div>
	);
}

/** One part of the contents: its label in small capitals, its title, its chapters. */
ChapterIndex.Part = function ChapterIndexPart(handle: Handle<ChapterIndex.PartProps>) {
	return () => {
		let { children, label, title } = handle.props;
		return (
			<section mix={[vstack({ gap: 3, align: "stretch" })]}>
				<h3
					mix={[raw({ margin: "0", fontWeight: "400", fontSize: "1.375rem", lineHeight: "1.2" })]}
				>
					<span
						mix={[
							smallCaps(),
							raw({ display: "block", fontSize: "0.9375rem", color: "var(--hv-accent)" }),
						]}
					>
						{label}
					</span>
					{title}
				</h3>
				<ol
					mix={[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0",
							borderBlockStart: "1px solid var(--hv-rule)",
						}),
					]}
				>
					{children}
				</ol>
			</section>
		);
	};
};

/** One chapter in the contents: label, title and its meta on a dotted leader, like a contents page. */
ChapterIndex.Entry = function ChapterIndexEntry(handle: Handle<ChapterIndex.EntryProps>) {
	return () => {
		let { href, label, marked = false, meta, note, title, tone = "default" } = handle.props;
		let heading = (
			<span mix={[vstack({ gap: 0, align: "start" }), raw({ minInlineSize: "0" })]}>
				<span mix={[smallCaps(), raw({ fontSize: "0.875rem", color: "var(--hv-soft)" })]}>
					{label}
				</span>
				<span
					mix={[
						raw({
							fontSize: "1.1875rem",
							fontStyle: tone === "default" ? "normal" : "italic",
							textWrap: "pretty",
						}),
					]}
				>
					{title}
				</span>
			</span>
		);
		return (
			<li
				data-marked={marked ? "" : undefined}
				mix={[
					raw({
						borderBlockEnd: "1px solid var(--hv-rule)",
						paddingBlock: "0.875rem",
						paddingInlineStart: tone === "aside" ? "1.25rem" : "0",
						opacity: tone === "forthcoming" ? "0.72" : "1",
						position: "relative",
					}),
					when(
						"&[data-marked]::before",
						raw({
							content: "''",
							position: "absolute",
							insetInlineStart: "-0.875rem",
							insetBlock: "0.875rem",
							inlineSize: "3px",
							backgroundColor: "var(--hv-accent)",
						}),
					),
				]}
			>
				<div
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							alignItems: "end",
							columnGap: "1rem",
						}),
					]}
				>
					{href === undefined ? (
						heading
					) : (
						<a href={href} mix={[quietLink(), raw({ display: "block" })]}>
							{heading}
						</a>
					)}
					<span
						mix={[
							raw({
								fontSize: "0.9375rem",
								color: "var(--hv-soft)",
								fontVariantNumeric: "oldstyle-nums tabular-nums",
								whiteSpace: "nowrap",
							}),
						]}
					>
						{meta}
					</span>
				</div>
				{note === undefined ? null : (
					<p
						mix={[
							raw({
								margin: "0.5rem 0 0",
								fontSize: "0.9375rem",
								fontStyle: "italic",
								color: "var(--hv-soft)",
								maxInlineSize: "40rem",
							}),
						]}
					>
						{note}
					</p>
				)}
			</li>
		);
	};
};

namespace ReaderSettings {
	export interface Props {
		prefs: ReaderPrefs;
		/** Where the form posts: the page it sits on, which it returns to. */
		action: string;
		/** Acknowledges a save that just landed, in the line under the button. */
		saved?: boolean;
	}

	export interface ChoiceProps {
		name: string;
		legend: string;
		value: string;
		options: readonly { value: string; label: string; sample?: Record<string, string> }[];
	}
}

/**
 * The reader's settings as one POST form: size, measure, paper and face as rows of radio
 * buttons drawn as type specimens. Saving keeps them in a cookie, so every chapter (and the
 * paper of every page) follows them without a script.
 */
export function ReaderSettings(handle: Handle<ReaderSettings.Props>) {
	return () => {
		let { action, prefs, saved = false } = handle.props;
		return (
			<form
				method="post"
				action={action}
				data-slot="hesper-vane-settings"
				mix={[vstack({ gap: 5, align: "stretch" })]}
			>
				<input type="hidden" name="intent" value="reader" />
				<Choice
					name="size"
					legend="Size"
					value={prefs.size}
					options={Object.entries(SIZES).map(([value, size]) => ({
						value,
						label: "Aa",
						sample: { fontSize: `calc(${size} * 0.95)` },
					}))}
				/>
				<Choice
					name="measure"
					legend="Line length"
					value={prefs.measure}
					options={Object.keys(MEASURES).map((value) => ({ value, label: value }))}
				/>
				<Choice
					name="paper"
					legend="Paper"
					value={prefs.paper}
					options={[
						{ value: "auto", label: "device" },
						{
							value: "light",
							label: "white",
							sample: { backgroundColor: "oklch(0.982 0.009 82)", color: "oklch(0.22 0.014 56)" },
						},
						{
							value: "sepia",
							label: "sepia",
							sample: { backgroundColor: "oklch(0.925 0.036 78)", color: "oklch(0.27 0.035 52)" },
						},
						{
							value: "dark",
							label: "night",
							sample: { backgroundColor: "oklch(0.19 0.01 60)", color: "oklch(0.9 0.014 80)" },
						},
					]}
				/>
				<Choice
					name="face"
					legend="Face"
					value={prefs.face}
					options={[
						{ value: "serif", label: "serif", sample: { fontFamily: "inherit" } },
						{ value: "sans", label: "sans", sample: { fontFamily: "var(--hv-sans)" } },
					]}
				/>
				<div mix={[hstack({ gap: 4, align: "center" }), raw({ flexWrap: "wrap" })]}>
					<button
						type="submit"
						mix={[
							raw({
								font: "inherit",
								padding: "0.5rem 1.25rem",
								border: "1px solid var(--hv-ink)",
								borderRadius: "999px",
								backgroundColor: "var(--hv-ink)",
								color: "var(--hv-paper)",
								cursor: "pointer",
							}),
							smallCaps(),
							hover(raw({ backgroundColor: "var(--hv-accent)", borderColor: "var(--hv-accent)" })),
							focusRing(),
						]}
					>
						Set the page
					</button>
					<span
						role="status"
						mix={[
							raw({
								fontSize: "0.875rem",
								fontStyle: "italic",
								color: saved ? "var(--hv-accent)" : "var(--hv-soft)",
							}),
						]}
					>
						{saved
							? "Saved. Every chapter on this device follows these now."
							: "Kept in a cookie on this device. Nothing else is stored."}
					</span>
				</div>
			</form>
		);
	};
}

/** One setting: a legend in small capitals and its options as specimen chips. */
function Choice(handle: Handle<ReaderSettings.ChoiceProps>) {
	return () => {
		let { legend, name, options, value } = handle.props;
		return (
			<fieldset mix={[raw({ border: "0", margin: "0", padding: "0", minInlineSize: "0" })]}>
				<legend
					mix={[
						smallCaps(),
						raw({ padding: "0", marginBlockEnd: "0.5rem", color: "var(--hv-soft)" }),
					]}
				>
					{legend}
				</legend>
				<div mix={[hstack({ gap: 2, align: "stretch" }), raw({ flexWrap: "wrap" })]}>
					{options.map((option) => (
						<label
							mix={[
								hstack({ gap: 0, align: "center", justify: "center" }),
								raw({
									minInlineSize: "3rem",
									minBlockSize: "2.75rem",
									paddingInline: "0.875rem",
									border: "1px solid var(--hv-rule)",
									borderRadius: "4px",
									cursor: "pointer",
									...option.sample,
								}),
								hover(raw({ borderColor: "var(--hv-soft)" })),
								has(
									":checked",
									raw({
										borderColor: "var(--hv-accent)",
										boxShadow: "inset 0 0 0 1px var(--hv-accent)",
									}),
								),
								has(
									":focus-visible",
									raw({ outline: "2px solid var(--hv-accent)", outlineOffset: "2px" }),
								),
							]}
						>
							<input
								type="radio"
								name={name}
								value={option.value}
								checked={option.value === value}
								mix={[
									raw({
										position: "absolute",
										opacity: "0",
										inlineSize: "1px",
										blockSize: "1px",
										margin: "0",
									}),
								]}
							/>
							<span mix={[option.label === "Aa" ? null : smallCaps()]}>{option.label}</span>
							{option.label === "Aa" ? (
								<span mix={[visuallyHidden()]}>{sizeName(option.value)}</span>
							) : null}
						</label>
					))}
				</div>
			</fieldset>
		);
	};
}

/** A size key's spoken name, for the chips that only show a specimen. */
function sizeName(value: string): string {
	if (value === "s") return "small";
	if (value === "l") return "large";
	if (value === "xl") return "largest";
	return "medium";
}

namespace PlaceForm {
	export interface Props {
		/** Where the form posts: the chapter it sits on. */
		action: string;
		story: string;
		chapter: string;
		/** Marks the button pressed when this chapter is already the reader's place. */
		kept: boolean;
		/** Acknowledges the place that was just kept, under the button. */
		saved?: boolean;
	}
}

/** "Keep my place here": a one-button form that sets the story's bookmark to this chapter. */
export function PlaceForm(handle: Handle<PlaceForm.Props>) {
	return () => {
		let { action, chapter, kept, saved = false, story } = handle.props;
		return (
			<form method="post" action={action} data-slot="hesper-vane-place">
				<input type="hidden" name="intent" value="place" />
				<input type="hidden" name="story" value={story} />
				<input type="hidden" name="chapter" value={chapter} />
				<button
					type="submit"
					aria-pressed={kept ? "true" : "false"}
					mix={[
						raw({
							font: "inherit",
							fontStyle: "italic",
							padding: "0.5rem 1rem",
							border: "1px solid var(--hv-rule)",
							borderRadius: "999px",
							backgroundColor: "transparent",
							color: "var(--hv-ink)",
							cursor: "pointer",
						}),
						hover(raw({ borderColor: "var(--hv-accent)", color: "var(--hv-accent)" })),
						when(
							"&[aria-pressed=true]",
							raw({ borderColor: "var(--hv-accent)", color: "var(--hv-accent)" }),
						),
						focusRing(),
					]}
				>
					{kept ? "❦ Your place is kept here" : "❦ Keep my place here"}
				</button>
				{saved && kept ? (
					<p
						role="status"
						mix={[
							raw({
								margin: "0.5rem 0 0",
								fontSize: "0.875rem",
								fontStyle: "italic",
								color: "var(--hv-soft)",
							}),
						]}
					>
						The library and the story’s page will offer this chapter next time.
					</p>
				) : null}
			</form>
		);
	};
}
