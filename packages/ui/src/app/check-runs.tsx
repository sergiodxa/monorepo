/**
 * The checks on a commit or pull request: one sentence counting them by state ("1 failing,
 * 1 pending and 22 successful checks") that discloses the app's runs, sorted failures first and
 * each drawn from run parts. Each state has its own icon shape and tone, and it works without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import {
	ChevronDownIcon,
	CircleCheckIcon,
	CircleDotIcon,
	CircleMinusIcon,
	CircleSlashIcon,
	CircleXIcon,
} from "@sdxc/icons";
import { animationHost, keyframes } from "@sdxc/u/animation";
import { fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { flex, gap, grow, inlineFlex, items, shrink } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { minIs, pb, pi } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import {
	font,
	nowrap,
	tabularNums,
	text,
	textDecoration,
	truncate,
	weight,
} from "@sdxc/u/typography";

/** Order rows and the summary's counts follow: what needs attention first, settled runs last. */
const STATE_ORDER: Record<CheckRuns.State, number> = {
	failure: 0,
	pending: 1,
	success: 2,
	skipped: 3,
	cancelled: 3,
};

/** The states in the order the summary sentence counts them. */
const SUMMARY_STATES: CheckRuns.State[] = ["failure", "pending", "success", "skipped", "cancelled"];

/**
 * Prop types for {@link CheckRuns} and its parts.
 */
export namespace CheckRuns {
	/** Where one run stands; `failure` reads danger, `pending` warning, `success` success. */
	export type State = "success" | "failure" | "pending" | "skipped" | "cancelled";

	/** Every string the summary and the icons show, so an app translates each one. */
	export interface Labels {
		/** One count of the summary per state, plural-aware: `(1) => "1 failing"`. */
		counts: Record<State, (count: number) => string>;
		/**
		 * The whole sentence around the joined counts, plural on the total:
		 * `(list, total) => \`${list} ${total === 1 ? "check" : "checks"}\``.
		 */
		summary: (list: string, total: number) => string;
		/** The name each state's icon announces ("Failed", "In progress"). */
		states: Record<State, string>;
		/** The summary when there are no runs ("No checks"). */
		empty: string;
	}

	/** Props accepted by {@link CheckRunIcon}. */
	export interface IconProps {
		/** Picks the glyph's shape and tone. */
		state: State;
		/** The state's name, announced in place of the shape ("Failed"). */
		label: string;
	}

	/** Props accepted by {@link CheckRuns}; the host is a `<details>`. */
	export interface Props<T> extends Omit<TagProps<"details">, "children" | "open"> {
		/** Every run in any order; the part sorts them failures first. */
		items: readonly T[];
		/** Reads a run's state, which the summary counts and the list sorts by. */
		stateOf: (item: T) => State;
		/** Draws one run as a {@link CheckRuns.Run}, called once per run in sorted order. */
		children: (item: T, index: number) => RemixNode;
		/** The strings the summary and icons show, so the part reads in any language. */
		labels: Labels;
		/** Locale the counts are joined in ("1 failing, 1 pending and 22 successful"). */
		locale?: string;
		/**
		 * Whether the list starts open. Unset, it opens exactly when a run failed, so the
		 * failure is on screen and a green list stays one line.
		 */
		open?: boolean;
	}

	/** What the list hands its runs. */
	export interface Context {
		labels: Labels;
	}

	/** Every native `<li>` attribute, plus the run's state. */
	export interface RunProps extends TagProps<"li"> {
		/** Picks the row's icon, announced through the list's `labels.states`. */
		state: State;
	}

	/** What a run hands its name and Details link, so the link's name ends with the run's. */
	export interface RunContext {
		nameId: string;
		detailsId: string;
	}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute; `href` is where the run's log lives. */
	export type DetailsProps = TagProps<"a">;
}

/**
 * Sorts runs failure → pending → success → skipped and cancelled, keeping the given order
 * within a state, so the run that needs attention is the first row.
 *
 * @param items The runs in any order.
 * @param stateOf Reads a run's state.
 * @returns A sorted copy.
 * @template T The app's run record.
 */
export function sortCheckRuns<T>(items: readonly T[], stateOf: (item: T) => CheckRuns.State): T[] {
	return items
		.map((item, index) => ({ item, index, order: STATE_ORDER[stateOf(item)] }))
		.sort((a, b) => a.order - b.order || a.index - b.index)
		.map(({ item }) => item);
}

/**
 * Writes the summary sentence: each state with runs counted through `labels.counts`, joined as
 * a list in `locale`, then wrapped by `labels.summary` with the total for its plural.
 *
 * @param states Each run's state.
 * @param labels The part's strings.
 * @param locale Locale the counts are joined in.
 * @returns The sentence, or `labels.empty` when there are no runs.
 * @example checkRunsSummary(runs.map((run) => run.state), labels, "en-GB") // "1 failing, 1 pending and 22 successful checks"
 */
export function checkRunsSummary(
	states: readonly CheckRuns.State[],
	labels: CheckRuns.Labels,
	locale?: string,
): string {
	if (states.length === 0) return labels.empty;
	let parts = SUMMARY_STATES.flatMap((state) => {
		let count = states.filter((each) => each === state).length;
		return count === 0 ? [] : [labels.counts[state](count)];
	});
	let list = new Intl.ListFormat(locale, { type: "conjunction", style: "long" }).format(parts);
	return labels.summary(list, states.length);
}

/**
 * Renders the summary sentence as the `<summary>` of a `<details>` that lists every run, failed
 * ones first, opening on its own when a run failed. It is complete as server HTML: the native
 * disclosure needs no island, and it reads only the theme's shared tokens.
 *
 * @param handle Runtime handle carrying the host `<details>`'s props.
 * @returns The render function producing the part's markup.
 * @template T The app's run record.
 * @example
 * <CheckRuns items={runs} stateOf={(run) => run.state} labels={labels} locale="en">
 * 	{(run) => (
 * 		<CheckRuns.Run key={run.id} state={run.state}>
 * 			<CheckRuns.Name>{run.name}</CheckRuns.Name>
 * 			<CheckRuns.Details href={run.href}>{t("checks.details")}</CheckRuns.Details>
 * 		</CheckRuns.Run>
 * 	)}
 * </CheckRuns>
 */
export function CheckRuns<T>(handle: Handle<CheckRuns.Props<T>, CheckRuns.Context>) {
	return () => {
		let { items: runs, stateOf, children, labels, locale, open, mix, ...rest } = handle.props;
		handle.context.set({ labels });
		let states = runs.map(stateOf);
		let sorted = sortCheckRuns(runs, stateOf);
		let overall = sorted.length === 0 ? undefined : stateOf(sorted[0] as T);
		let isOpen = open ?? states.includes("failure");

		return (
			<details
				{...rest}
				open={isOpen}
				data-slot="check-runs"
				data-state={overall}
				mix={mergeMix([minIs(0), text("sm")], mix)}
			>
				<summary
					data-slot="check-runs-summary"
					mix={[
						flex(),
						items("center"),
						gap(2),
						pb(1),
						rounded("sm"),
						cursor("pointer"),
						weight("medium"),
						fg("neutral.emphasis"),
						raw({ listStyle: "none", "&::-webkit-details-marker": { display: "none" } }),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
					]}
				>
					{overall === undefined ? null : (
						<CheckRunIcon state={overall} label={labels.states[overall]} />
					)}
					<span mix={[grow(), minIs(0)]}>{checkRunsSummary(states, labels, locale)}</span>
					{runs.length === 0 ? null : (
						<ChevronDownIcon
							size={16}
							aria-hidden="true"
							mix={[
								shrink(0),
								fg("neutral.muted"),
								motionSafe(raw({ transition: "rotate 150ms ease" })),
								when(":is(details[open] > summary) > &", raw({ rotate: "180deg" })),
							]}
						/>
					)}
				</summary>
				{runs.length === 0 ? null : (
					<ul data-slot="check-runs-list" mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
						{sorted.map((run, index) => children(run, index))}
					</ul>
				)}
			</details>
		);
	};
}

/**
 * One run as a ruled row: its state's icon, then its {@link CheckRuns.Name},
 * {@link CheckRuns.Workflow}, {@link CheckRuns.Duration} and {@link CheckRuns.Details} in the
 * order written; the duration and link sit at the row's end.
 *
 * @param handle Runtime handle carrying the row's `<li>` props.
 * @returns The render function producing the row.
 * @example <CheckRuns.Run key={run.id} state={run.state}><CheckRuns.Name>{run.name}</CheckRuns.Name></CheckRuns.Run>
 */
CheckRuns.Run = function CheckRunsRun(handle: Handle<CheckRuns.RunProps, CheckRuns.RunContext>) {
	return () => {
		let { state, children, mix, ...rest } = handle.props;
		let list = handle.context.get(CheckRuns) as CheckRuns.Context | undefined;
		handle.context.set({ nameId: `${handle.id}-name`, detailsId: `${handle.id}-details` });

		return (
			<li
				{...rest}
				data-slot="check-run"
				data-state={state}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						gap(2),
						pb(1.5),
						pi(1),
						minIs(0),
						raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" }),
					],
					mix,
				)}
			>
				<CheckRunIcon state={state} label={list?.labels.states[state] ?? state} />
				{children}
			</li>
		);
	};
};

/**
 * The run's name, truncated to one line; a {@link CheckRuns.Details} link in the same run
 * reads it after its own text.
 *
 * @param handle Runtime handle carrying the `<span>`'s props.
 * @returns The render function producing the name.
 * @example <CheckRuns.Name>test (ubuntu-latest)</CheckRuns.Name>
 */
CheckRuns.Name = function CheckRunsName(handle: Handle<CheckRuns.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let run = handle.context.get(CheckRuns.Run) as CheckRuns.RunContext | undefined;
		return (
			<span
				id={run?.nameId}
				{...rest}
				data-slot="check-run-name"
				mix={mergeMix(
					[weight("medium"), fg("neutral.emphasis"), truncate(), raw({ flex: "0 1 auto" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The workflow the run belongs to ("CI / pull_request"), muted after the name and taking the
 * row's spare width.
 *
 * @param handle Runtime handle carrying the `<span>`'s props.
 * @returns The render function producing the workflow.
 * @example <CheckRuns.Workflow>CI / pull_request</CheckRuns.Workflow>
 */
CheckRuns.Workflow = function CheckRunsWorkflow(handle: Handle<CheckRuns.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="check-run-workflow"
				mix={mergeMix([fg("neutral.muted"), truncate(), minIs(0), raw({ flex: "1 1 0" })], mix)}
			/>
		);
	};
};

/**
 * How long the run took, already formatted ("2m 14s"), in tabular monospace at the row's end.
 *
 * @param handle Runtime handle carrying the `<span>`'s props.
 * @returns The render function producing the duration.
 * @example <CheckRuns.Duration>2m 14s</CheckRuns.Duration>
 */
CheckRuns.Duration = function CheckRunsDuration(handle: Handle<CheckRuns.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="check-run-duration"
				mix={mergeMix(
					[
						shrink(0),
						font("mono"),
						text("xs"),
						fg("neutral.muted"),
						tabularNums(),
						nowrap(),
						raw({ marginInlineStart: "auto" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The link to the run's log. Its accessible name is its text followed by the run's
 * {@link CheckRuns.Name} ("Details test (ubuntu-latest)"), so a list of them stays distinguishable.
 *
 * @param handle Runtime handle carrying the `<a>`'s props.
 * @returns The render function producing the link.
 * @example <CheckRuns.Details href={run.href}>{t("checks.details")}</CheckRuns.Details>
 */
CheckRuns.Details = function CheckRunsDetails(handle: Handle<CheckRuns.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let run = handle.context.get(CheckRuns.Run) as CheckRuns.RunContext | undefined;
		return (
			<a
				id={run?.detailsId}
				aria-labelledby={run ? `${run.detailsId} ${run.nameId}` : undefined}
				{...rest}
				data-slot="check-run-details"
				mix={mergeMix(
					[
						shrink(0),
						rounded("sm"),
						fg("brand"),
						textDecoration("none"),
						hover(textDecoration("underline")),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
						when(":not([data-slot=check-run-duration]) + &", raw({ marginInlineStart: "auto" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A state's named icon, read by shape as well as tone (✗ failure, ● pending, ✓ success, ⊘ skipped,
 * ⊖ cancelled), also usable alone as a commit's status. The pending icon pulses until the run
 * settles, and holds still under reduced motion.
 *
 * @param handle Runtime handle carrying the state and its name.
 * @returns The render function producing the icon.
 * @example <CheckRunIcon state="failure" label={t("checks.failed")} />
 */
export function CheckRunIcon(handle: Handle<CheckRuns.IconProps>) {
	return () => {
		let { state, label } = handle.props;

		return (
			<span
				role="img"
				aria-label={label}
				data-slot="check-run-icon"
				data-state={state}
				mix={[
					inlineFlex(),
					shrink(0),
					fg("neutral.muted"),
					keyframes("ui-check-run-pending", {
						"0%, 100%": { opacity: 1 },
						"50%": { opacity: 0.35 },
					}),
					when('&[data-state="failure"]', fg("danger")),
					when('&[data-state="pending"]', [
						fg("warning"),
						motionSafe(
							animationHost("ui-check-run-pending", {
								duration: "1.4s",
								easing: "ease-in-out",
								iterationCount: "infinite",
							}),
						),
					]),
					when('&[data-state="success"]', fg("success")),
				]}
			>
				<StateGlyph state={state} />
			</span>
		);
	};
}

/** Props for {@link StateGlyph}. */
interface StateGlyphProps {
	state: CheckRuns.State;
}

/**
 * Draws the glyph for one state at the row's 16px icon size.
 *
 * @param handle Runtime handle carrying the state.
 * @returns The render function producing the glyph.
 */
function StateGlyph(handle: Handle<StateGlyphProps>) {
	return () => {
		let { state } = handle.props;
		switch (state) {
			case "failure":
				return <CircleXIcon size={16} aria-hidden="true" />;
			case "pending":
				return <CircleDotIcon size={16} aria-hidden="true" />;
			case "success":
				return <CircleCheckIcon size={16} aria-hidden="true" />;
			case "skipped":
				return <CircleSlashIcon size={16} aria-hidden="true" />;
			case "cancelled":
				return <CircleMinusIcon size={16} aria-hidden="true" />;
		}
	};
}
