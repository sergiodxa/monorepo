/**
 * A conversation anchored to lines of a change, as parts a caller arranges: the cited lines,
 * the comment cards, a suggested change drawn as a small diff, a reply box and Resolve, all plain
 * POST forms that reload the thread's own frame. A resolved or outdated thread folds to one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";
import type { Hunk } from "@sdxc/diff";

import { ChevronDownIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { flexWrap, hstack, shrink, vstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { minIs, p, pb, pi } from "@sdxc/u/size";
import { focusVisible, when } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { TextArea } from "../components/textarea.js";
import { Timeline } from "../components/timeline.js";

import { Diff } from "./diff.js";

/** Field the reply form posts its text under. */
const REPLY_FIELD = "body";

/** Field the resolve form posts the thread's next state under, `"true"` or `"false"`. */
const RESOLVED_FIELD = "resolved";

/**
 * Prop types for {@link ReviewThread} and its parts.
 */
export namespace ReviewThread {
	/** Lines of a file drawn as a small diff: the code a thread is about, or a suggestion. */
	export interface Lines {
		/** The file's path, which names the excerpt. */
		path: string;
		/** The lines to draw, as parsed hunks. */
		hunks: readonly Hunk[];
		/** Language the lines highlight as. */
		language?: string;
	}

	/** Every string the thread's forms and diffs show or announce; the library ships no copy. */
	export interface Labels {
		/** The reply box's name and its button, such as "Reply". */
		reply: string;
		/** Shown in the empty reply box, such as "Reply…". */
		replyPlaceholder?: string;
		/** The button on an open thread, such as "Resolve conversation". */
		resolve: string;
		/** The button on a resolved thread, such as "Unresolve conversation". */
		unresolve: string;
		/** Heads a suggestion block, such as "Suggested change". */
		suggestion: string;
		/** The button under a suggestion with an `applyAction`, such as "Apply suggestion". */
		applySuggestion: string;
		/** Hidden column headers for the excerpt and suggestion tables. */
		columns: Diff.ColumnLabels;
	}

	/** Props accepted by {@link ReviewThread}: every native `<div>` attribute for its root. */
	export interface Props extends TagProps<"div"> {
		/** The thread is resolved, which folds it behind its {@link ReviewThread.Summary}. */
		resolved?: boolean;
		/** The lines the thread cites have changed since, which folds it. */
		outdated?: boolean;
		/** The named frame the thread renders in, which every form reloads in place. */
		frame?: string;
		/** Every string the thread's forms and diffs show or announce. */
		labels: Labels;
	}

	/** What a thread hands its parts. */
	export interface Context {
		state: "open" | "resolved" | "outdated";
		resolved: boolean;
		frame?: string;
		labels: Labels;
	}

	/** Every native `<summary>` attribute. */
	export interface SummaryProps extends TagProps<"summary"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Every native `<figure>` attribute, plus the lines it draws. */
	export interface ExcerptProps extends Omit<TagProps<"figure">, "children">, Lines {}

	/** Every native `<div>` attribute, plus the change and where accepting it posts. */
	export interface SuggestionProps extends TagProps<"div">, Lines {
		/** Where "Apply suggestion" posts; omitted, the suggestion only reads. */
		applyAction?: string;
	}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native `<form>` attribute, plus where it posts. */
	export interface FormProps extends Omit<TagProps<"form">, "method"> {
		/** Where the form posts. */
		action: string;
	}
}

/** The defaults a part reads when rendered outside a thread. */
const DEFAULT_CONTEXT: ReviewThread.Context = {
	state: "open",
	resolved: false,
	labels: {
		reply: "",
		resolve: "",
		unresolve: "",
		suggestion: "",
		applySuggestion: "",
		columns: { oldNumber: "", newNumber: "", oldText: "", change: "" },
	},
};

/**
 * Lays out the parts given, in the order given. Open, it shows them all; resolved or outdated,
 * it folds them into a closed `<details>` behind its {@link ReviewThread.Summary}. Every form is a
 * plain POST, so it works without script and needs no island; with the page's runtime, `frame`
 * reloads only the thread in place.
 *
 * @param handle Runtime handle carrying the thread's props.
 * @returns The render function producing the thread.
 * @example
 * <ReviewThread id={`thread-${id}`} frame={`thread-${id}`} labels={labels}>
 * 	<ReviewThread.Comments>{comments}</ReviewThread.Comments>
 * 	<ReviewThread.Footer>
 * 		<ReviewThread.Reply action={`/threads/${id}/replies`} />
 * 		<ReviewThread.Resolve action={`/threads/${id}/resolve`} />
 * 	</ReviewThread.Footer>
 * </ReviewThread>
 * @example
 * <ReviewThread resolved labels={labels}>
 * 	<ReviewThread.Summary>{t("thread.resolvedBy", { name: "ana" })}</ReviewThread.Summary>
 * 	<ReviewThread.Comments>{comments}</ReviewThread.Comments>
 * </ReviewThread>
 */
export function ReviewThread(handle: Handle<ReviewThread.Props, ReviewThread.Context>) {
	return () => {
		let { children, frame, labels, mix, outdated, resolved, ...rest } = handle.props;
		let state = threadState(resolved, outdated);
		handle.context.set({ state, resolved: resolved === true, frame, labels });

		return (
			<div
				{...rest}
				data-slot="review-thread"
				data-state={state}
				mix={mergeMix(
					[
						minIs(0),
						rounded("md"),
						border({ color: "neutral.border", width: 1 }),
						raw({
							overflow: "clip",
							backgroundColor: "var(--review-thread-bg)",
							"--review-thread-bg": "var(--ui-surface-raised, var(--ui-bg, Canvas))",
						}),
					],
					mix,
				)}
			>
				{state === "open" ? (
					<div data-slot="review-thread-content" mix={[vstack({ gap: 3 }), p(3), minIs(0)]}>
						{children}
					</div>
				) : (
					<details
						data-slot="review-thread-details"
						mix={[
							minIs(0),
							/**
							 * A `<details>` holds everything after its summary in one box of its own, so the
							 * parts space themselves by margins, which fold away with that box.
							 */
							raw({
								"&[open]": { paddingBlockEnd: "0.75rem" },
								"& > :not(summary)": { marginInline: "0.75rem", marginBlockStart: "0.75rem" },
							}),
						]}
					>
						{children}
					</details>
				)}
			</div>
		);
	};
}

/** Which way the thread draws: open, or folded as resolved (first) or outdated. */
function threadState(
	resolved: boolean | undefined,
	outdated: boolean | undefined,
): "open" | "resolved" | "outdated" {
	if (resolved) return "resolved";
	if (outdated) return "outdated";
	return "open";
}

/**
 * The one line a resolved or outdated thread folds to, first wherever it is written, with a
 * chevron that turns as it opens: write who resolved it, or an {@link ReviewThread.Outdated}
 * badge and the {@link ReviewThread.Path}. An open thread draws nothing for it.
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the line.
 * @example <ReviewThread.Summary>ana marked this conversation as resolved</ReviewThread.Summary>
 */
ReviewThread.Summary = function ReviewThreadSummary(handle: Handle<ReviewThread.SummaryProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let thread =
			(handle.context.get(ReviewThread) as ReviewThread.Context | undefined) ?? DEFAULT_CONTEXT;
		if (thread.state === "open") return null;
		return (
			<summary
				data-slot="review-thread-summary"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center" }),
						flexWrap("wrap"),
						pi(3),
						pb(2),
						text("sm"),
						fg("neutral.muted"),
						cursor("pointer"),
						raw({
							listStyle: "none",
							"&::-webkit-details-marker": { display: "none" },
						}),
						when(
							":is(details[open]) > &",
							raw({ borderBlockEnd: "1px solid var(--ui-neutral-border)" }),
						),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
					],
					mix,
				)}
			>
				<ChevronDownIcon
					size={16}
					aria-hidden="true"
					mix={[
						shrink(0),
						raw({ rotate: "-90deg" }),
						when("&:dir(rtl)", raw({ rotate: "90deg" })),
						motionSafe(raw({ transition: "rotate 150ms ease" })),
						when(":is(details[open] > summary) > &", raw({ rotate: "0deg" })),
					]}
				/>
				{children}
			</summary>
		);
	};
};

/**
 * The badge naming a thread whose lines changed since, such as "Outdated", for its summary.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the badge.
 */
ReviewThread.Outdated = function ReviewThreadOutdated(handle: Handle<ReviewThread.SpanProps>) {
	return () => (
		<Badge color="warning" variant="outline" data-slot="review-thread-outdated" {...handle.props} />
	);
};

/**
 * The cited file's path in the summary, so a folded outdated thread still says what it is about.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the path.
 */
ReviewThread.Path = function ReviewThreadPath(handle: Handle<ReviewThread.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="review-thread-path"
				{...rest}
				mix={mergeMix([font("mono"), text("xs"), raw({ overflowWrap: "anywhere" })], mix)}
			/>
		);
	};
};

/**
 * The code the thread is about: the file's path over its lines as a small unified diff, so the
 * thread reads on the timeline, or after the diff moved on, as it did beside the code.
 *
 * @param handle Runtime handle carrying the host `<figure>`'s props and the lines.
 * @returns The render function producing the excerpt.
 */
ReviewThread.Excerpt = function ReviewThreadExcerpt(handle: Handle<ReviewThread.ExcerptProps>) {
	return () => {
		let { path, hunks, language, mix, ...rest } = handle.props;
		let thread =
			(handle.context.get(ReviewThread) as ReviewThread.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<figure
				data-slot="review-thread-excerpt"
				{...rest}
				mix={mergeMix(
					[
						raw({ margin: 0, overflow: "clip" }),
						rounded("md"),
						border({ color: "neutral.border", width: 1 }),
					],
					mix,
				)}
			>
				<figcaption
					mix={[
						pi(3),
						pb(1.5),
						bg("neutral.bg-tint"),
						font("mono"),
						text("xs"),
						weight(600),
						raw({ overflowWrap: "anywhere" }),
					]}
				>
					{path}
				</figcaption>
				<Diff.Hunks
					path={path}
					hunks={hunks}
					language={language}
					anchored={false}
					labels={{ columns: thread.labels.columns }}
				/>
			</figure>
		);
	};
};

/**
 * The thread's comment cards, oldest first: write `Timeline.Comment`s inside, which sit on the
 * thread's own surface.
 *
 * @param handle Runtime handle carrying the timeline's props.
 * @returns The render function producing the comments.
 */
ReviewThread.Comments = function ReviewThreadComments(handle: Handle<Timeline.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Timeline
				{...rest}
				mix={[raw({ "--ui-timeline-surface": "var(--review-thread-bg)" }), mix]}
			/>
		);
	};
};

/**
 * The badge on a comment from a review not yet submitted, such as "Pending", so its author
 * knows only they see it. Write it in the comment's `Timeline.Description`.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the badge.
 */
ReviewThread.Pending = function ReviewThreadPending(handle: Handle<ReviewThread.SpanProps>) {
	return () => (
		<Badge color="warning" variant="outline" data-slot="review-thread-pending" {...handle.props} />
	);
};

/**
 * A change the reviewer proposes, drawn as a small diff under its heading, with an "Apply
 * suggestion" form when it has an `applyAction`; hidden fields among the children post with it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props and the change.
 * @returns The render function producing the suggestion.
 */
ReviewThread.Suggestion = function ReviewThreadSuggestion(
	handle: Handle<ReviewThread.SuggestionProps>,
) {
	return () => {
		let { path, hunks, language, applyAction, children, mix, ...rest } = handle.props;
		let thread =
			(handle.context.get(ReviewThread) as ReviewThread.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<div
				data-slot="review-thread-suggestion"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 0 }),
						rounded("md"),
						border({ color: "neutral.border", width: 1 }),
						raw({ overflow: "clip" }),
					],
					mix,
				)}
			>
				<p
					mix={[
						raw({ margin: 0 }),
						pi(3),
						pb(1.5),
						bg("neutral.bg-tint"),
						text("xs"),
						weight(600),
						fg("neutral.muted"),
					]}
				>
					{thread.labels.suggestion}
				</p>
				<Diff.Hunks
					path={path}
					hunks={hunks}
					language={language}
					anchored={false}
					labels={{ columns: thread.labels.columns }}
				/>
				{applyAction ? (
					<form
						method="post"
						action={applyAction}
						data-rmx-target={thread.frame}
						data-slot="review-thread-apply"
						mix={[
							hstack({ justify: "end" }),
							pi(3),
							pb(2),
							raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" }),
						]}
					>
						{children}
						<Button type="submit" size="sm" color="neutral" variant="surface">
							{thread.labels.applySuggestion}
						</Button>
					</form>
				) : null}
			</div>
		);
	};
};

/**
 * Stacks the reply box and Resolve under the comments.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the footer.
 */
ReviewThread.Footer = function ReviewThreadFooter(handle: Handle<ReviewThread.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div data-slot="review-thread-footer" {...rest} mix={mergeMix([vstack({ gap: 2 })], mix)} />
		);
	};
};

/**
 * The reply box: a required text area posting its text as `body`, and its button. Hidden fields
 * among the children, such as a CSRF token, post with it.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props.
 * @returns The render function producing the form.
 */
ReviewThread.Reply = function ReviewThreadReply(handle: Handle<ReviewThread.FormProps>) {
	return () => {
		let { action, children, mix, ...rest } = handle.props;
		let thread =
			(handle.context.get(ReviewThread) as ReviewThread.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<form
				data-rmx-target={thread.frame}
				data-slot="review-thread-reply"
				{...rest}
				method="post"
				action={action}
				mix={mergeMix([vstack({ gap: 2 })], mix)}
			>
				{children}
				<TextArea
					name={REPLY_FIELD}
					required
					rows={2}
					aria-label={thread.labels.reply}
					placeholder={thread.labels.replyPlaceholder}
				/>
				<span mix={[hstack({ justify: "end" })]}>
					<Button type="submit" size="sm">
						{thread.labels.reply}
					</Button>
				</span>
			</form>
		);
	};
};

/**
 * Resolve, or Unresolve on a resolved thread, posting the thread's next state as
 * `resolved=true|false`. Hidden fields among the children post with it.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props.
 * @returns The render function producing the form.
 */
ReviewThread.Resolve = function ReviewThreadResolve(handle: Handle<ReviewThread.FormProps>) {
	return () => {
		let { action, children, ...rest } = handle.props;
		let thread =
			(handle.context.get(ReviewThread) as ReviewThread.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<form
				data-rmx-target={thread.frame}
				data-slot="review-thread-resolve"
				{...rest}
				method="post"
				action={action}
			>
				{children}
				<input type="hidden" name={RESOLVED_FIELD} value={thread.resolved ? "false" : "true"} />
				<Button type="submit" size="sm" color="neutral" variant="outline">
					{thread.resolved ? thread.labels.unresolve : thread.labels.resolve}
				</Button>
			</form>
		);
	};
};
