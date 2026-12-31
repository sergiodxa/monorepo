/**
 * What an assistant did before it answered, as composable parts: a "Thinking" disclosure with
 * its busy and done labels, its narration, and steps (searched, read, ran a command) that can
 * open onto their own output. Native `<details>` throughout, so it opens without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ChevronDownIcon, ChevronRightIcon } from "@sdxc/icons";
import { keyframes } from "@sdxc/u/animation";
import { fg } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { open, when } from "@sdxc/u/state";
import { rotate } from "@sdxc/u/transform";
import { text } from "@sdxc/u/typography";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** The attribute a reply carries while its text streams in, which turns the summary live. */
const BUSY_SELECTOR = ':where([aria-busy="true"])';

/** The activity once a replay folded it, whose summary says what was done again. */
const COLLAPSED_SELECTOR = ":where([data-stream-collapsed])";

/** Text a streaming replay leaves whole, so the summary never types itself out. */
const STREAM_SKIP = { "data-stream-skip": "" };

/** Keyframes for the busy label's light sweep. */
const SHIMMER = "ui-activity-shimmer";

/** Keyframes for the running step's dots. */
const DOTS = "ui-activity-dots";

/** Prop types for {@link Activity} and its compound parts. */
export namespace Activity {
	/** Props accepted by {@link Activity}: every native `<details>` attribute. */
	export interface Props extends TagProps<"details"> {
		/** An {@link Activity.Summary}, then an optional {@link Activity.Note} and {@link Activity.Steps}. */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.Summary}. */
	export interface SummaryProps extends TagProps<"summary"> {
		/**
		 * The summary's words: plain text, or an {@link Activity.Busy} with an
		 * {@link Activity.Done} so the line changes while the reply streams.
		 */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.Busy}. */
	export interface BusyProps extends TagProps<"span"> {
		/** What the summary says while the reply around it is busy, such as "Thinking". */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.Done}. */
	export interface DoneProps extends TagProps<"span"> {
		/** What the summary says once the work is done, such as "Thought for 8s". */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.Note}. */
	export interface NoteProps extends TagProps<"p"> {
		/** The assistant's own words on what it is about to do. */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.Steps}. */
	export interface StepsProps extends TagProps<"ol"> {
		/** {@link Activity.Step} rows in the order they happened. */
		children: RemixNode;
		/** Frames the list with dividers, for a run of similar steps inside another step. */
		boxed?: boolean;
	}

	/** Props accepted by {@link Activity.Step}. */
	export interface StepProps extends Omit<TagProps<"li">, "title"> {
		/**
		 * An optional {@link Activity.StepIcon} and what happened, in the past tense ("Searched
		 * the web") or the present while `running`; or one {@link Activity.StepDetails}.
		 */
		children: RemixNode;
		/** Draws the step as still in progress, with moving dots in place of its icon. */
		running?: boolean;
		/**
		 * How long a streamed replay dwells on this step, in milliseconds, so a search or a command
		 * reads as taking time; while it dwells the step shows the moving dots.
		 */
		duration?: number;
	}

	/** Props accepted by {@link Activity.StepIcon}. */
	export interface StepIconProps extends TagProps<"span"> {
		/** A 16px glyph for the kind of step. */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.StepDetails}. */
	export interface StepDetailsProps extends TagProps<"details"> {
		/**
		 * An {@link Activity.StepSummary}, then what the step opens onto: a command's output, or
		 * an {@link Activity.Steps} `boxed` run.
		 */
		children: RemixNode;
	}

	/** Props accepted by {@link Activity.StepSummary}. */
	export interface StepSummaryProps extends TagProps<"summary"> {
		/** An optional {@link Activity.StepIcon} and what happened. */
		children: RemixNode;
	}
}

/**
 * Renders the disclosure. Pass `open` while the reply streams so its steps show as they
 * arrive; a replay folds it once the answer starts, and history leaves it closed.
 *
 * @example
 * <Activity open>
 * 	<Activity.Summary><Activity.Busy>Thinking</Activity.Busy><Activity.Done>Thought for 8s</Activity.Done></Activity.Summary>
 * 	<Activity.Steps>
 * 		<Activity.Step><Activity.StepIcon><GlobeIcon /></Activity.StepIcon>Searched the web</Activity.Step>
 * 	</Activity.Steps>
 * </Activity>
 */
export function Activity(handle: Handle<Activity.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<details
				{...rest}
				data-slot="activity"
				data-stream-collapse=""
				mix={mergeMix(
					[
						raw({ display: "block", marginBlockEnd: "1rem" }),
						open(when("& > summary > svg", rotate(180))),
						open(when("& > summary", raw({ marginBlockEnd: "0.625rem" }))),
					],
					mix,
				)}
			>
				{children}
			</details>
		);
	};
}

/**
 * The disclosure's line and its chevron: the {@link Activity.Done} label, or the shimmering
 * {@link Activity.Busy} one while the reply around it streams.
 */
Activity.Summary = function ActivitySummary(handle: Handle<Activity.SummaryProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				{...rest}
				{...STREAM_SKIP}
				data-slot="activity-summary"
				mix={mergeMix(
					[
						keyframes(SHIMMER, {
							"0%": { backgroundPosition: "100% 0" },
							"100%": { backgroundPosition: "-100% 0" },
						}),
						text("sm"),
						fg("neutral.fg-muted"),
						raw({
							display: "inline-flex",
							alignItems: "center",
							gap: "0.25rem",
							inlineSize: "fit-content",
							cursor: "pointer",
							listStyle: "none",
							"&::-webkit-details-marker": { display: "none" },
							"&:hover": { color: "var(--ui-neutral-fg-emphasis)" },
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
								borderRadius: "var(--ui-radius-sm, 0.25rem)",
							},
							"& [data-activity-label=busy]": { display: "none" },
							[`${BUSY_SELECTOR} & [data-activity-label=busy]`]: { display: "inline" },
							[`${BUSY_SELECTOR} & [data-activity-label=done]`]: { display: "none" },
							[`${COLLAPSED_SELECTOR} & [data-activity-label=busy]`]: { display: "none" },
							[`${COLLAPSED_SELECTOR} & [data-activity-label=done]`]: { display: "inline" },
						}),
						media(
							"(prefers-reduced-motion: no-preference)",
							raw({
								[`${BUSY_SELECTOR} & [data-activity-label=busy]`]: {
									backgroundImage:
										"linear-gradient(90deg, var(--ui-neutral-fg-muted) 35%, var(--ui-neutral-fg-emphasis) 50%, var(--ui-neutral-fg-muted) 65%)",
									backgroundSize: "200% 100%",
									backgroundClip: "text",
									WebkitBackgroundClip: "text",
									color: "transparent",
									animationName: SHIMMER,
									animationDuration: "1.6s",
									animationTimingFunction: "linear",
									animationIterationCount: "infinite",
								},
							}),
						),
					],
					mix,
				)}
			>
				{children}
				<ChevronDownIcon size={14} aria-hidden="true" />
			</summary>
		);
	};
};

/**
 * What the summary says while the reply around it is busy (`aria-busy="true"`); it shimmers
 * until the reply settles or a replay folds the activity, then gives way to {@link Activity.Done}.
 */
Activity.Busy = function ActivityBusy(handle: Handle<Activity.BusyProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<span {...rest} data-slot="activity-busy" data-activity-label="busy">
				{children}
			</span>
		);
	};
};

/** What the summary says once the work is done; hidden while an {@link Activity.Busy} shows. */
Activity.Done = function ActivityDone(handle: Handle<Activity.DoneProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<span {...rest} data-slot="activity-done" data-activity-label="done">
				{children}
			</span>
		);
	};
};

/** The assistant's narration, set as body text above its steps. */
Activity.Note = function ActivityNote(handle: Handle<Activity.NoteProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="activity-note"
				mix={mergeMix(
					[raw({ margin: "0 0 0.75rem", lineHeight: "1.6" }), fg("neutral.fg-emphasis")],
					mix,
				)}
			>
				{children}
			</p>
		);
	};
};

/** The steps, in order; `boxed` frames a run of them with dividers. */
Activity.Steps = function ActivitySteps(handle: Handle<Activity.StepsProps>) {
	return () => {
		let { boxed = false, children, mix, ...rest } = handle.props;
		return (
			<ol
				{...rest}
				data-slot="activity-steps"
				data-boxed={boxed ? "" : undefined}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						raw({
							display: "grid",
							gap: "0.5rem",
							"&[data-boxed]": {
								gap: "0",
								border: "1px solid var(--ui-neutral-border)",
								borderRadius: "var(--ui-radius-lg, 0.75rem)",
								overflow: "hidden",
							},
							"&[data-boxed] > li": { paddingBlock: "0.5rem", paddingInline: "0.875rem" },
							"&[data-boxed] > li + li": { borderBlockStart: "1px solid var(--ui-neutral-border)" },
						}),
					],
					mix,
				)}
			>
				{children}
			</ol>
		);
	};
};

/** Selects a step's `<li>`, the ancestor its glyphs read the running state from. */
const STEP = "[data-activity-step]";

/** Selects a step working right now during a replay, which shows the dots in place of its icon. */
const STEP_CURRENT = `${BUSY_SELECTOR} ${STEP}:is([data-stream-current], :has([data-stream-current]))`;

/**
 * Sets a glyph (the icon, the dots, the chevron) on the first line of a step's text, centred
 * on that line and spaced from the words, so a label that wraps keeps its glyph at the top.
 */
function glyph() {
	return raw({
		alignItems: "center",
		blockSize: "1lh",
		verticalAlign: "top",
		flexShrink: 0,
	});
}

/**
 * The four dots a running step shows in place of its icon. Hidden until the step around it is
 * `running` or is the one a replay is working on; a step that opens onto output shows them in
 * its {@link Activity.StepSummary} instead.
 */
function RunningDots() {
	return () => (
		<span
			aria-hidden="true"
			data-activity-dots=""
			mix={[
				keyframes(DOTS, {
					"0%, 100%": { opacity: "1" },
					"50%": { opacity: "0.25" },
				}),
				glyph(),
				raw({
					display: "none",
					marginInlineEnd: "0.5rem",
					[`${STEP}[data-running] &`]: { display: "inline-flex" },
					[`${STEP_CURRENT} &`]: { display: "inline-flex" },
					[`${STEP}:has(> [data-activity-step-part="details"]) > &[data-activity-dots]`]: {
						display: "none",
					},
					"& > span": {
						display: "inline-grid",
						gridTemplateColumns: "repeat(2, 4px)",
						gap: "3px",
						inlineSize: "16px",
						placeContent: "center",
					},
					"& i": {
						inlineSize: "4px",
						blockSize: "4px",
						borderRadius: "999px",
						backgroundColor: "var(--ui-brand-fg)",
					},
				}),
				media(
					"(prefers-reduced-motion: no-preference)",
					raw({
						"& i": {
							animationName: DOTS,
							animationDuration: "1.2s",
							animationIterationCount: "infinite",
						},
						"& i:nth-child(2)": { animationDelay: "0.3s" },
						"& i:nth-child(4)": { animationDelay: "0.6s" },
						"& i:nth-child(3)": { animationDelay: "0.9s" },
					}),
				),
			]}
		>
			<span>
				<i />
				<i />
				<i />
				<i />
			</span>
		</span>
	);
}

/**
 * One step: an optional {@link Activity.StepIcon} and its words in a muted line, or an
 * {@link Activity.StepDetails} that opens onto the step's output. While it runs, moving dots
 * stand in for its icon.
 *
 * @example <Activity.Step><Activity.StepIcon><GlobeIcon /></Activity.StepIcon>Searched the web</Activity.Step>
 * @example
 * <Activity.Step>
 * 	<Activity.StepDetails>
 * 		<Activity.StepSummary><Activity.StepIcon><TerminalIcon /></Activity.StepIcon>Ran the tests</Activity.StepSummary>
 * 		<pre>1 failed</pre>
 * 	</Activity.StepDetails>
 * </Activity.Step>
 */
Activity.Step = function ActivityStep(handle: Handle<Activity.StepProps>) {
	return () => {
		let { children, duration, running = false, mix, ...rest } = handle.props;
		return (
			<li
				{...rest}
				data-slot="activity-step"
				data-activity-step=""
				data-running={running ? "" : undefined}
				data-stream-pause={duration}
				mix={mergeMix([text("sm"), fg("neutral.fg-muted"), raw({ minInlineSize: 0 })], mix)}
			>
				<RunningDots />
				{children}
			</li>
		);
	};
};

/** The step's 16px glyph for its kind of work, which the moving dots replace while it runs. */
Activity.StepIcon = function ActivityStepIcon(handle: Handle<Activity.StepIconProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="activity-step-icon"
				data-activity-step-part="icon"
				mix={mergeMix(
					[
						glyph(),
						raw({
							display: "inline-flex",
							marginInlineEnd: "0.5rem",
							[`${STEP}[data-running] &`]: { display: "none" },
							[`${STEP_CURRENT} &`]: { display: "none" },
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

/** A step that opens onto what it produced, closed until the reader asks for it. */
Activity.StepDetails = function ActivityStepDetails(handle: Handle<Activity.StepDetailsProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<details
				{...rest}
				data-slot="activity-step-details"
				data-activity-step-part="details"
				mix={mergeMix(
					[
						raw({ "& > :not(summary)": { marginBlockStart: "0.5rem" } }),
						open(when("& > summary > [data-activity-chevron]", rotate(90))),
					],
					mix,
				)}
			>
				{children}
			</details>
		);
	};
};

/** The line of a step that opens onto output: its dots, icon and words, then a chevron. */
Activity.StepSummary = function ActivityStepSummary(handle: Handle<Activity.StepSummaryProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				{...rest}
				data-slot="activity-step-summary"
				data-activity-step-part="summary"
				mix={mergeMix(
					[
						raw({
							display: "block",
							cursor: "pointer",
							listStyle: "none",
							inlineSize: "fit-content",
							"&::-webkit-details-marker": { display: "none" },
							"&:hover": { color: "var(--ui-neutral-fg-emphasis)" },
						}),
					],
					mix,
				)}
			>
				<RunningDots />
				{children}
				<span
					aria-hidden="true"
					data-activity-chevron=""
					mix={[
						glyph(),
						mirrorInRtl(),
						raw({ display: "inline-flex", marginInlineStart: "0.5rem" }),
					]}
				>
					<ChevronRightIcon size={14} aria-hidden="true" />
				</span>
			</summary>
		);
	};
};
