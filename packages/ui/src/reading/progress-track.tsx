/**
 * A reader's place in a story as a track of short bars, one per chapter: each a link, the
 * current one drawn thicker, and every one before it filled. The fill comes from CSS reading
 * which step is current, so the steps take no index and the track needs no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";

/**
 * The fill a step's bar takes, set on the step's item or link by the state it is in. Each
 * rule sits on a different element from the bar, so no two rules compete for one property.
 */
const FILL = "--ui-progress-track-fill";

/**
 * Prop types for {@link ProgressTrack} and its compound parts.
 */
export namespace ProgressTrack {
	/**
	 * The custom properties the track reads, set on the root through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** A step ahead of the reader. */
		"--ui-progress-track-ahead"?: string;
		/** A step behind the reader. */
		"--ui-progress-track-read"?: string;
		/** The step being read. */
		"--ui-progress-track-current"?: string;
		/** A linked step's bar under the pointer. */
		"--ui-progress-track-hover"?: string;
		/** A step's bar thickness; 2px by default. */
		"--ui-progress-track-thickness"?: string;
		/** The current step's bar thickness; 4px by default. */
		"--ui-progress-track-current-thickness"?: string;
		/** The space between steps; 3px by default. */
		"--ui-progress-track-gap"?: string;
		/** The caption's colour. */
		"--ui-progress-track-caption-fg"?: string;
	}

	/** Every native `<nav>` attribute; `aria-label` names the landmark. */
	export interface Props extends TagProps<"nav"> {}

	/** Every native `<p>` attribute. */
	export interface CaptionProps extends TagProps<"p"> {}

	/** Every native `<ol>` attribute. */
	export interface StepsProps extends TagProps<"ol"> {}

	/**
	 * Every native `<a>` attribute; `children` name the step for a screen reader, and a step
	 * without `href` is a bar with no link, such as a chapter still to come.
	 */
	export type StepProps = TagProps<"a"> & {
		/** The step being read, announced as the current step; one per track. */
		current?: boolean;
	};
}

/**
 * Renders the track as a `<nav>` stacking a {@link ProgressTrack.Caption} over the
 * {@link ProgressTrack.Steps}, in the order written. Restyle the bars through
 * {@link ProgressTrack.CustomProperties}.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the track.
 * @example
 * <ProgressTrack aria-label="Your place in the story">
 * 	<ProgressTrack.Caption>4 of 7 chapters</ProgressTrack.Caption>
 * 	<ProgressTrack.Steps>
 * 		<ProgressTrack.Step href="/weir/1">Chapter One</ProgressTrack.Step>
 * 		<ProgressTrack.Step href="/weir/2" current>Chapter Two</ProgressTrack.Step>
 * 	</ProgressTrack.Steps>
 * </ProgressTrack>
 */
export function ProgressTrack(handle: Handle<ProgressTrack.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<nav
				data-slot="progress-track"
				{...rest}
				mix={mergeMix([vstack({ gap: 2, align: "stretch" })], mix)}
			/>
		);
	};
}

/**
 * A line over the track saying where the reader is, such as "4 of 7 chapters".
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the caption.
 * @example <ProgressTrack.Caption>4 of 7 chapters, in reading order</ProgressTrack.Caption>
 */
ProgressTrack.Caption = function ProgressTrackCaption(handle: Handle<ProgressTrack.CaptionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="progress-track-caption"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						raw({
							fontSize: "0.9375rem",
							color: "var(--ui-progress-track-caption-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The steps in reading order as equal columns, each bar before the current step filled.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the steps.
 * @example <ProgressTrack.Steps>{steps}</ProgressTrack.Steps>
 */
ProgressTrack.Steps = function ProgressTrackSteps(handle: Handle<ProgressTrack.StepsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="progress-track-steps"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						raw({
							display: "grid",
							gridAutoFlow: "column",
							gridAutoColumns: "minmax(0, 1fr)",
							gap: "var(--ui-progress-track-gap, 3px)",
							"& > li:has(~ li [aria-current='step'])": {
								[FILL]: "var(--ui-progress-track-read, var(--ui-brand-border-strong))",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One step: a bar with a target the height of a line, linked when it has `href`. Its
 * children are its accessible name, read by a screen reader and hidden from view; pass
 * `title` too for a tooltip.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its step.
 * @example <ProgressTrack.Step href="/weir/4" current>Chapter Four: The Sluice</ProgressTrack.Step>
 */
ProgressTrack.Step = function ProgressTrackStep(handle: Handle<ProgressTrack.StepProps>) {
	return () => {
		let { children, current = false, mix, ...rest } = handle.props;
		let content = (
			<>
				<span
					aria-hidden="true"
					data-slot="progress-track-bar"
					mix={[
						raw({
							display: "block",
							flexGrow: "1",
							blockSize: current
								? "var(--ui-progress-track-current-thickness, 4px)"
								: "var(--ui-progress-track-thickness, 2px)",
							backgroundColor: current
								? "var(--ui-progress-track-current, var(--ui-neutral-fg-emphasis))"
								: `var(${FILL}, var(--ui-progress-track-ahead, var(--ui-neutral-border)))`,
						}),
					]}
				/>
				<span mix={[visuallyHidden()]}>{children}</span>
			</>
		);
		let look = [
			raw({ display: "flex", alignItems: "center", minBlockSize: "1.25rem", color: "inherit" }),
		];
		if (rest.href === undefined) {
			return (
				<li>
					<span
						aria-current={current ? "step" : undefined}
						data-slot="progress-track-step"
						{...(rest as TagProps<"span">)}
						mix={mergeMix(look, mix as TagProps<"span">["mix"])}
					>
						{content}
					</span>
				</li>
			);
		}
		return (
			<li>
				<a
					aria-current={current ? "step" : undefined}
					data-slot="progress-track-step"
					{...rest}
					mix={mergeMix(
						[
							...look,
							raw({
								"&:hover": { [FILL]: "var(--ui-progress-track-hover, var(--ui-brand-fg))" },
								"&:focus-visible": {
									outline: "2px solid var(--ui-brand-ring)",
									outlineOffset: "2px",
								},
							}),
						],
						mix,
					)}
				>
					{content}
				</a>
			</li>
		);
	};
};
