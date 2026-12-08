/**
 * The box at the end of a pull request that answers "can I merge, and if not, why?": one ruled
 * row part per precondition (reviews, checks, conflicts), then a split merge button whose method
 * menu is a native radio group. Merging is a plain form POST, so the whole box works without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import {
	CheckIcon,
	ChevronDownIcon,
	CircleCheckIcon,
	CircleDotIcon,
	CircleIcon,
	CircleXIcon,
	GitMergeIcon,
	GitPullRequestClosedIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { flex, flexCol, flexWrap, gap, grow, inlineFlex, items, shrink } from "@sdxc/u/layout";
import { minIs, p, pb, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { leading, pretty, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Card } from "../components/card.js";
import { Group } from "../components/group.js";
import { Popover } from "../components/popover.js";

/** The methods offered when `methods` is unset, in the order the menu lists them. */
const DEFAULT_METHODS: MergeBox.Method[] = ["merge", "squash", "rebase"];

/** The field name the chosen method posts under. */
const METHOD_FIELD = "method";

/**
 * Prop types for {@link MergeBox}.
 */
export namespace MergeBox {
	/**
	 * Where the pull request stands: `ready` can merge, `blocked` waits on a review or a check,
	 * `conflicts` needs the branch updated, and `merged` and `closed` are settled.
	 */
	export type State = "ready" | "blocked" | "conflicts" | "merged" | "closed";

	/** How the branch lands: a merge commit, one squashed commit, or rebased commits. */
	export type Method = "merge" | "squash" | "rebase";

	/** The tone a row reads in: met is `success`, waiting `warning`, failing `danger`. */
	export type Tone = "success" | "warning" | "danger" | "neutral";

	/** Every string the merge control shows, so an app translates each one. */
	export interface Labels {
		/** Each method's button text ("Merge pull request", "Squash and merge", "Rebase and merge"). */
		methods: Record<Method, string>;
		/** One line under each method in the menu ("All commits will be added to the base branch"). */
		methodDetails?: Partial<Record<Method, string>>;
		/** The menu toggle's name and the menu's legend ("Choose a merge method"). */
		chooseMethod: string;
		/**
		 * One sentence per open state: for `blocked` and `conflicts` the reason the button is
		 * disabled, and for `ready` an optional hint.
		 */
		status: Partial<Record<State, string>>;
	}

	/** Props accepted by {@link MergeBox}; the host is a `<section>`. */
	export interface Props extends TagProps<"section"> {
		/** Enables the merge button only at `ready`, and picks the settled outcome's icon. */
		state: State;
	}

	/** What a box hands its parts. */
	export interface Context {
		id: string;
		state: State;
	}

	/** Every native `<div>` attribute, plus how the precondition stands. */
	export interface RowProps extends TagProps<"div"> {
		/** Picks the row's icon and color, so met, waiting and failing read apart at a glance. */
		tone: Tone;
	}

	/** Every native `<span>` attribute. */
	export interface RowTextProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native `<form>` attribute, plus what the merge posts and how the menu reads. */
	export interface ControlProps extends Omit<TagProps<"form">, "method"> {
		/** Where the form posts; the body carries `method` and any hidden fields among the children. */
		action: string;
		/** The methods offered. @default ["merge", "squash", "rebase"] */
		methods?: Method[];
		/** The method chosen when the box renders. Defaults to the first of `methods`. */
		defaultMethod?: Method;
		/** Every string the control shows, so it reads in any language. */
		labels: Labels;
	}

	/** Every native `<p>` attribute. */
	export interface OutcomeMessageProps extends TagProps<"p"> {}
}

/**
 * Renders the box around its parts: the {@link MergeBox.Row} preconditions, then a
 * {@link MergeBox.Control} while the request is open or a {@link MergeBox.Outcome} once it is
 * settled, each in the order written and ruled from the one before.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the box's markup.
 * @example
 * <MergeBox state="ready">
 * 	<MergeBox.Row tone="success"><MergeBox.RowTitle>{t("pr.approved", { count: 1 })}</MergeBox.RowTitle></MergeBox.Row>
 * 	<MergeBox.Control action={href("pulls.merge", { number })} labels={mergeLabels} />
 * </MergeBox>
 * @example
 * <MergeBox state="merged">
 * 	<MergeBox.Outcome>
 * 		<MergeBox.OutcomeMessage>{t("pr.merged")}</MergeBox.OutcomeMessage>
 * 		<MergeBox.FollowUp><Button>{t("pr.deleteBranch")}</Button></MergeBox.FollowUp>
 * 	</MergeBox.Outcome>
 * </MergeBox>
 */
export function MergeBox(handle: Handle<MergeBox.Props, MergeBox.Context>) {
	return () => {
		let { state, mix, ...rest } = handle.props;
		handle.context.set({ id: handle.id, state });

		return (
			<Card
				{...rest}
				data-slot="merge-box"
				data-state={state}
				mix={mergeMix([raw({ overflow: "clip" }), minIs(0)], mix)}
			/>
		);
	};
}

/**
 * One precondition as a ruled row: a toned icon whose shape follows the tone (✓ met, ● waiting,
 * ✗ failing), then a column holding the title, detail and body in the order written.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 */
MergeBox.Row = function MergeBoxRow(handle: Handle<MergeBox.RowProps>) {
	return () => {
		let { tone, children, mix, ...rest } = handle.props;

		return (
			<div
				data-slot="merge-box-row"
				{...rest}
				data-tone={tone}
				mix={mergeMix(
					[
						flex(),
						gap(3),
						p(4),
						minIs(0),
						when("& + &", raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" })),
					],
					mix,
				)}
			>
				<ToneIcon tone={tone} />
				<div mix={[flex(), flexCol(), gap(1), grow(), minIs(0)]}>{children}</div>
			</div>
		);
	};
};

/**
 * The row's claim, such as "1 approving review" or "All checks have passed".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the title.
 */
MergeBox.RowTitle = function MergeBoxRowTitle(handle: Handle<MergeBox.RowTextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="merge-box-row-title"
				{...rest}
				mix={mergeMix([weight("semibold"), fg("neutral.emphasis"), leading(1.4), pretty()], mix)}
			/>
		);
	};
};

/**
 * One muted sentence under the row's title, such as "24 successful checks".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the detail.
 */
MergeBox.RowDetail = function MergeBoxRowDetail(handle: Handle<MergeBox.RowTextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="merge-box-row-detail"
				{...rest}
				mix={mergeMix([text("sm"), fg("neutral.muted"), pretty()], mix)}
			/>
		);
	};
};

/**
 * Content below the row's text, such as a `CheckRuns` list.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 */
MergeBox.RowBody = function MergeBoxRowBody(handle: Handle<MergeBox.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="merge-box-row-body" {...rest} mix={mergeMix([minIs(0), pb(1)], mix)} />;
	};
};

/** Props for {@link ToneIcon}. */
interface ToneIconProps {
	tone: MergeBox.Tone;
}

/**
 * A row's icon in a filled circle of its tone. The shape repeats the tone, so a row never relies
 * on hue alone; the title beside it names the state, so the icon is decorative.
 *
 * @param handle Runtime handle carrying the tone.
 * @returns The render function producing the icon.
 */
function ToneIcon(handle: Handle<ToneIconProps>) {
	return () => {
		let { tone } = handle.props;

		return (
			<span
				aria-hidden="true"
				data-slot="merge-box-icon"
				data-tone={tone}
				mix={[
					inlineFlex(),
					items("center"),
					raw({ justifyContent: "center", inlineSize: "2rem", blockSize: "2rem" }),
					shrink(0),
					rounded("full"),
					bg("neutral.tint"),
					fg("neutral.muted"),
					when('&[data-tone="success"]', [bg("success.solid"), fg("success.onSolid")]),
					when('&[data-tone="warning"]', [bg("warning.solid"), fg("warning.onSolid")]),
					when('&[data-tone="danger"]', [bg("danger.solid"), fg("danger.onSolid")]),
				]}
			>
				<ToneGlyph tone={tone} />
			</span>
		);
	};
}

/**
 * The glyph for one tone at the row icon's 16px size.
 *
 * @param handle Runtime handle carrying the tone.
 * @returns The render function producing the glyph.
 */
function ToneGlyph(handle: Handle<ToneIconProps>) {
	return () => {
		switch (handle.props.tone) {
			case "success":
				return <CircleCheckIcon size={16} />;
			case "warning":
				return <CircleDotIcon size={16} />;
			case "danger":
				return <CircleXIcon size={16} />;
			case "neutral":
				return <CircleIcon size={16} />;
		}
	};
}

/**
 * The merge form: a submit button joined to a toggle that opens the method menu, and the
 * state's sentence. Each method's label sits in the submit button and only the checked radio's
 * shows, so the button's text and accessible name follow the choice with no script. The submit
 * button states `formmethod` because the `method` radios shadow `form.method` for any script that
 * reads it. Space picks a method in the menu, Escape closes it, and Enter merges. Hidden fields
 * among the children, such as a CSRF token, post with the merge.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props.
 * @returns The render function producing the form.
 */
MergeBox.Control = function MergeBoxControl(handle: Handle<MergeBox.ControlProps>) {
	return () => {
		let {
			action,
			methods = DEFAULT_METHODS,
			defaultMethod: requested,
			labels,
			children,
			mix,
			...rest
		} = handle.props;
		let box = handle.context.get(MergeBox) as MergeBox.Context | undefined;
		let id = box?.id ?? handle.id;
		let state = box?.state ?? "ready";
		let defaultMethod =
			requested !== undefined && methods.includes(requested) ? requested : (methods[0] ?? "merge");
		let menuId = `${id}-methods`;
		let statusId = `${id}-status`;
		let disabled = state !== "ready";
		let status = labels.status[state];
		let describedBy = status === undefined ? undefined : statusId;
		let chosenRules: Parameters<typeof raw>[0] = {
			'& [data-slot="merge-box-method-label"]': { display: "none" },
		};
		for (let method of methods) {
			chosenRules[
				`&:has(input[name="${METHOD_FIELD}"][value="${method}"]:checked) [data-slot="merge-box-method-label"][data-method="${method}"]`
			] = { display: "inline" };
		}

		return (
			<form
				data-slot="merge-box-form"
				{...rest}
				method="post"
				action={action}
				mix={mergeMix(
					[
						flex(),
						flexWrap(),
						items("center"),
						gap(3),
						p(4),
						raw({
							borderBlockStart: "1px solid var(--ui-neutral-border)",
							"&:first-child": { borderBlockStart: "none" },
						}),
						raw(chosenRules),
					],
					mix,
				)}
			>
				{children}
				<Group>
					<Button
						type="submit"
						formmethod="post"
						color={disabled ? "neutral" : "success"}
						disabled={disabled}
						aria-describedby={describedBy}
						data-slot="merge-box-submit"
					>
						{methods.map((method) => (
							<span data-slot="merge-box-method-label" data-method={method}>
								{labels.methods[method]}
							</span>
						))}
					</Button>
					<Button
						color={disabled ? "neutral" : "success"}
						disabled={disabled}
						commandfor={menuId}
						command="toggle-popover"
						aria-label={labels.chooseMethod}
						aria-describedby={describedBy}
						aria-haspopup="true"
						data-slot="merge-box-toggle"
						mix={[
							pi(2.5),
							raw({ borderRadius: "var(--ui-button-radius, var(--ui-radius-md, 0.375rem))" }),
						]}
					>
						<ChevronDownIcon size={16} aria-hidden="true" />
					</Button>
				</Group>
				<Popover
					id={menuId}
					placement="bottom-start"
					data-slot="merge-box-methods"
					mix={[p(1), raw({ minInlineSize: "16rem", maxInlineSize: "min(22rem, 100vw - 2rem)" })]}
				>
					<fieldset mix={[raw({ border: "none", margin: 0, padding: 0, minInlineSize: 0 })]}>
						<legend mix={[visuallyHidden()]}>{labels.chooseMethod}</legend>
						{methods.map((method) => (
							<MethodOption
								method={method}
								checked={method === defaultMethod}
								label={labels.methods[method]}
								detail={labels.methodDetails?.[method]}
							/>
						))}
					</fieldset>
				</Popover>
				{status === undefined ? null : (
					<p
						id={statusId}
						data-slot="merge-box-status"
						mix={[
							raw({ margin: 0, flex: "1 1 12rem" }),
							minIs(0),
							text("sm"),
							fg("neutral.muted"),
							pretty(),
						]}
					>
						{status}
					</p>
				)}
			</form>
		);
	};
};

/** Props for {@link MethodOption}. */
interface MethodOptionProps {
	method: MergeBox.Method;
	checked: boolean;
	label: string;
	detail?: string;
}

/**
 * One method as a menu row: a visually hidden radio posting `method`, a check that marks the
 * chosen row, the method's name and its one-line detail. The whole row is the radio's label.
 *
 * @param handle Runtime handle carrying the method and its strings.
 * @returns The render function producing the row.
 */
function MethodOption(handle: Handle<MethodOptionProps>) {
	return () => {
		let { method, checked, label, detail } = handle.props;

		return (
			<label
				data-slot="merge-box-method"
				data-method={method}
				mix={[
					flex(),
					items("start"),
					gap(2),
					pi(3),
					pb(2),
					rounded("md"),
					cursor("default"),
					text("sm"),
					fg("neutral.emphasis"),
					hover(bg("neutral.bg-tint-hover")),
					when("&:has(:focus-visible)", [
						bg("brand.tint"),
						outline({ color: "brand.ring", offset: 2 }),
					]),
					when("& > svg", [
						raw({ visibility: "hidden", marginBlockStart: "0.125rem" }),
						shrink(0),
						fg("brand"),
					]),
					when("&:has(:checked) > svg", raw({ visibility: "visible" })),
				]}
			>
				<input
					type="radio"
					name={METHOD_FIELD}
					value={method}
					defaultChecked={checked}
					mix={[visuallyHidden()]}
				/>
				<CheckIcon size={16} aria-hidden="true" />
				<span mix={[flex(), flexCol(), gap(0.5), minIs(0)]}>
					<span mix={[weight("medium")]}>{label}</span>
					{detail === undefined ? null : (
						<span mix={[text("xs"), fg("neutral.muted"), pretty()]}>{detail}</span>
					)}
				</span>
			</label>
		);
	};
}

/**
 * The settled box: the outcome's icon (merged or closed, from the box's state), then the
 * message and follow-up in the order written, such as "Delete branch".
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the outcome row.
 */
MergeBox.Outcome = function MergeBoxOutcome(handle: Handle<MergeBox.DivProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let box = handle.context.get(MergeBox) as MergeBox.Context | undefined;
		let state = box?.state === "closed" ? "closed" : "merged";

		return (
			<div
				data-slot="merge-box-outcome"
				{...rest}
				data-state={state}
				mix={mergeMix(
					[
						flex(),
						flexWrap(),
						items("center"),
						gap(3),
						p(4),
						raw({
							borderBlockStart: "1px solid var(--ui-neutral-border)",
							"&:first-child": { borderBlockStart: "none" },
						}),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					data-slot="merge-box-icon"
					data-state={state}
					mix={[
						inlineFlex(),
						items("center"),
						raw({ justifyContent: "center", inlineSize: "2rem", blockSize: "2rem" }),
						shrink(0),
						rounded("full"),
						bg("brand.solid"),
						fg("brand.onSolid"),
						when('&[data-state="closed"]', [bg("danger.solid"), fg("danger.onSolid")]),
					]}
				>
					{state === "merged" ? <GitMergeIcon size={16} /> : <GitPullRequestClosedIcon size={16} />}
				</span>
				{children}
			</div>
		);
	};
};

/**
 * The settled request's outcome, such as "Pull request successfully merged and closed".
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the message.
 */
MergeBox.OutcomeMessage = function MergeBoxOutcomeMessage(
	handle: Handle<MergeBox.OutcomeMessageProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="merge-box-status"
				{...rest}
				mix={mergeMix(
					[raw({ margin: 0, flex: "1 1 12rem" }), minIs(0), weight("medium"), pretty()],
					mix,
				)}
			/>
		);
	};
};

/**
 * What follows a settled request beside its message, such as a "Delete branch" form.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the follow-up.
 */
MergeBox.FollowUp = function MergeBoxFollowUp(handle: Handle<MergeBox.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="merge-box-follow-up" {...rest} mix={mergeMix([shrink(0)], mix)} />;
	};
};
