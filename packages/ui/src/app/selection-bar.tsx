/**
 * The floating bar at the foot of a list, as pieces a caller arranges: it reads "Viewing 1–50 of
 * 1,234" with page links, and morphs into "✕ 3 selected · Pause P · Delete X" once rows are
 * checked, each action a submit button that posts the checked ids and answers to its key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { opacity, rounded, visibility } from "@sdxc/u/effects";
import { mergeMix, pointerEvents, raw } from "@sdxc/u/general";
import {
	center,
	flex,
	flexWrap,
	gap,
	hidden,
	inlineFlex,
	insBe,
	items,
	justify,
	relative,
	shrink,
	sticky,
	zstack,
} from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, maxIs, mi, mis, pb, pi, pie } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { scale } from "@sdxc/u/transform";
import { nowrap, tabularNums, text, weight } from "@sdxc/u/typography";

import { durations, easings } from "../animations/tokens.js";
import { Button } from "../components/button.js";
import { Keyboard } from "../components/keyboard.js";
import { floatingSurface } from "../styles/floating-surface.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { selectionBarSync } from "./mixins/selection-bar-sync.js";

/** Distance the bar keeps from the bottom of its scroll container. */
const OFFSET = "var(--ui-selection-bar-offset, 1rem)";

/** The marker attribute the bar's layout selects its parts by. */
const PART = "data-selection-bar-part";

/** Prop types for {@link SelectionBar}, its parts and {@link SelectionBarController}. */
export namespace SelectionBar {
	/** Every native `<div>` attribute, plus what the bar counts and announces. */
	export interface Props extends TagProps<"div"> {
		/** The `id` of the region holding the `[data-selection-item]` checkboxes. */
		target: string;
		/** The `id` of the form those checkboxes submit with. Defaults to `target`. */
		form?: string;
		/** The count with a `{count}` placeholder, such as "{count} selected". */
		selectedLabel: string;
		/** Announced once the selection empties, such as "Selection cleared". */
		clearedLabel: string;
		/** Locale for the count. Defaults to the runtime's. */
		locale?: string;
		/** The toolbar's accessible name, such as "Monitor list". */
		"aria-label": string;
	}

	/** What the bar shares with its actions. */
	export interface Context {
		/** The form every action submits. */
		formId: string;
	}

	/** Every native `<div>` attribute, plus the clear button's accessible name. */
	export interface SelectionProps extends TagProps<"div"> {
		/** The clear button's accessible name, such as "Clear selection". */
		clearLabel: string;
	}

	/** Every native `<a>` attribute; without `href` the link is a disabled placeholder. */
	export type PageLinkProps = TagProps<"a"> & {
		/** The link's accessible name, such as "Next page". */
		"aria-label": string;
	};

	/**
	 * Every `Button` attribute: a submit button for the form holding the rows' checkboxes, so
	 * it sends every checked id under the checkboxes' own name; `name` and `value` tell one
	 * endpoint's actions apart (`intent=archive`).
	 */
	export interface ActionProps extends Omit<TagProps<"button">, "color"> {
		/** A single key that runs the action while rows are selected, printed as a key cap. */
		shortcut?: string;
		/** Draws the action in the danger tone; put it last. */
		danger?: boolean;
	}

	/** Props {@link SelectionBarController} serializes for hydration, which is why they are a `type`. */
	export type ControllerProps = {
		target: string;
		selected: string;
		cleared: string;
		locale?: string;
	};
}

/**
 * Renders the bar as the list's footer row and, once rows are selected, a floating bar stuck to
 * the bottom of the scroll container. Its {@link SelectionBar.Pagination} and
 * {@link SelectionBar.Selection} layers share one grid cell so the morph cross-fades in place;
 * without a pagination layer the idle bar hides. The selection layer appears once the
 * `@sdxc/ui/app/selection-bar` island loads.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar.
 * @example
 * <SelectionBar target="monitors" aria-label="Monitors" selectedLabel="{count} selected" clearedLabel="Selection cleared">
 * 	<SelectionBar.Pagination>
 * 		<SelectionBar.Summary>Viewing 1–50 of 1,234</SelectionBar.Summary>
 * 		<SelectionBar.Previous aria-label="Previous page" />
 * 		<SelectionBar.Next href="?page=2" aria-label="Next page" />
 * 	</SelectionBar.Pagination>
 * 	<SelectionBar.Selection clearLabel="Clear selection">
 * 		<SelectionBar.Action shortcut="p" name="intent" value="pause">Pause</SelectionBar.Action>
 * 		<SelectionBar.Action shortcut="x" name="intent" value="delete" danger>Delete</SelectionBar.Action>
 * 	</SelectionBar.Selection>
 * </SelectionBar>
 */
export function SelectionBar(handle: Handle<SelectionBar.Props, SelectionBar.Context>) {
	return () => {
		let { target, form, selectedLabel, clearedLabel, locale, children, mix, ...rest } =
			handle.props;
		handle.context.set({ formId: form ?? target });

		return (
			<div
				{...rest}
				role="toolbar"
				data-slot="selection-bar"
				data-state="idle"
				mix={mergeMix(
					[
						relative(),
						zstack(),
						is("100%"),
						pb(1),
						text("sm"),
						morphTransition("opacity"),
						/**
						 * Idle, the bar is the list's quiet footer row; it sticks to the bottom of the
						 * scroll container only while rows are selected, when its actions float.
						 */
						when('&[data-state="selecting"]', [sticky(), insBe(OFFSET), z(10)]),
						when(`&[data-state="idle"]:not(:has(> [${PART}=pagination]))`, [
							opacity(0),
							pointerEvents(),
						]),
					],
					mix,
				)}
			>
				{children}
				<SelectionBarController
					target={target}
					selected={selectedLabel}
					cleared={clearedLabel}
					locale={locale}
				/>
			</div>
		);
	};
}

/**
 * The layers' shared look: a centred, wrapping row that fades with the morph; each layer sets
 * its own gap.
 *
 * @returns The mixins every layer starts from.
 */
function layer() {
	return [
		flex(),
		flexWrap(),
		items("center"),
		justify("center"),
		morphTransition("opacity, transform, visibility"),
	];
}

/**
 * The idle layer: the list's footer row, its {@link SelectionBar.Summary} at the start and
 * {@link SelectionBar.Previous}/{@link SelectionBar.Next} at the end. It fades out while rows
 * are selected.
 *
 * @param handle Runtime handle carrying the layer's props.
 * @returns The render function producing the layer.
 * @example <SelectionBar.Pagination><SelectionBar.Summary>…</SelectionBar.Summary></SelectionBar.Pagination>
 */
SelectionBar.Pagination = function SelectionBarPagination(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="selection-bar-pagination"
				data-selection-bar-part="pagination"
				{...rest}
				mix={mergeMix(
					[
						...layer(),
						gap(0.5),
						when('[data-state="selecting"] > &', [opacity(0), scale(0.98), hiddenLayer()]),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The range text, such as "Viewing 1–50 of 1,234", which pushes the page links to the row's end.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the summary.
 * @example <SelectionBar.Summary>Viewing 1–50 of 1,234</SelectionBar.Summary>
 */
SelectionBar.Summary = function SelectionBarSummary(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="selection-bar-summary"
				{...rest}
				mix={mergeMix(
					[
						fg("neutral"),
						tabularNums(),
						nowrap(),
						raw({ marginInlineEnd: "auto", paddingInlineEnd: "0.375rem" }),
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
 * The previous page's link as a square icon target; without `href` it is a disabled
 * placeholder that keeps the pair in place on the first page.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <SelectionBar.Previous href="?page=1" aria-label="Previous page" />
 */
SelectionBar.Previous = function SelectionBarPrevious(handle: Handle<SelectionBar.PageLinkProps>) {
	return () => (
		<PageLink {...handle.props} rel="prev">
			{handle.props.children ?? (
				<ChevronLeftIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
			)}
		</PageLink>
	);
};

/**
 * The next page's link as a square icon target; without `href` it is a disabled placeholder
 * that keeps the pair in place on the last page.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <SelectionBar.Next href="?page=3" aria-label="Next page" />
 */
SelectionBar.Next = function SelectionBarNext(handle: Handle<SelectionBar.PageLinkProps>) {
	return () => (
		<PageLink {...handle.props} rel="next">
			{handle.props.children ?? (
				<ChevronRightIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
			)}
		</PageLink>
	);
};

/**
 * The selecting layer: a floating bar led by the clear button and the live count, then a rule
 * and its {@link SelectionBar.Action}s. It stays inert until rows are selected.
 *
 * @param handle Runtime handle carrying the layer's props.
 * @returns The render function producing the layer.
 * @example <SelectionBar.Selection clearLabel="Clear selection">{actions}</SelectionBar.Selection>
 */
SelectionBar.Selection = function SelectionBarSelection(
	handle: Handle<SelectionBar.SelectionProps>,
) {
	return () => {
		let { clearLabel, children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="selection-bar-selection"
				data-selection-bar-part="selection"
				inert
				{...rest}
				mix={mergeMix(
					[
						...layer(),
						gap(1),
						is("fit-content"),
						maxIs("100%"),
						mi("auto"),
						floatingSurface(),
						rounded("xl"),
						pi(1.5),
						pb(1),
						when('[data-state="idle"] > &', [opacity(0), scale(0.98), hiddenLayer()]),
					],
					mix,
				)}
			>
				<span mix={[flex(), items("center"), gap(1), shrink(0), pie(2)]}>
					<button
						type="button"
						data-slot="selection-clear"
						aria-label={clearLabel}
						title={clearLabel}
						mix={[
							interactiveTransition(),
							center(),
							is(7),
							bs(7),
							rounded("md"),
							border({ width: 0 }),
							bg("transparent"),
							fg("neutral.muted"),
							hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
							focusVisible(outline({ color: "brand.ring", offset: 2 })),
						]}
					>
						<XIcon size={16} aria-hidden="true" />
					</button>
					<span
						data-slot="selection-count"
						mix={[fg("neutral.emphasis"), weight(500), tabularNums(), nowrap()]}
					/>
				</span>
				<span aria-hidden="true" mix={[is("1px"), bs(5), bg("neutral.border"), shrink(0)]} />
				{children}
			</div>
		);
	};
};

/**
 * One bulk action: a submit button for the bar's form that posts unless `formMethod` says
 * otherwise, with its `shortcut` as a key cap that runs it while rows are selected. Put an
 * icon before the label as a child; it is drawn muted.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <SelectionBar.Action shortcut="p" name="intent" value="pause"><PauseIcon />Pause</SelectionBar.Action>
 */
SelectionBar.Action = function SelectionBarAction(handle: Handle<SelectionBar.ActionProps>) {
	return () => {
		let { shortcut, danger, children, mix, ...rest } = handle.props;
		let context = handle.context.get(SelectionBar) as SelectionBar.Context | undefined;
		return (
			<Button
				type="submit"
				form={context?.formId}
				formMethod="post"
				variant="ghost"
				size="sm"
				color={danger ? "danger" : "neutral"}
				data-slot="selection-bar-action"
				data-selection-key={shortcut}
				aria-keyshortcuts={shortcut?.toUpperCase()}
				{...rest}
				mix={mergeMix([gap(1.5), weight(400), when("& > svg", fg("neutral.muted"))], mix)}
			>
				{children}
				{shortcut ? (
					<Keyboard aria-hidden="true" mix={[mis(1), media("(hover: none)", hidden())]}>
						{shortcut.toUpperCase()}
					</Keyboard>
				) : null}
			</Button>
		);
	};
};

/**
 * The morph's fade: 200ms ease-out, and none under reduced motion. Both live in one rule so
 * the reduced-motion override always outranks the fade, whatever order the page met them in.
 *
 * @param properties The properties that fade.
 * @returns The mixin carrying the transition.
 */
function morphTransition(properties: string) {
	return raw({
		transitionProperty: properties,
		transitionDuration: `${durations.normal}ms`,
		transitionTimingFunction: easings.decelerate,
		"@media (prefers-reduced-motion: reduce)": { transitionDuration: "0s" },
	});
}

/**
 * Styles the layer that is not showing: invisible once its fade ends, so its controls leave
 * the tab order and the accessibility tree even before the island marks it `inert`.
 *
 * @returns The mixins for a hidden layer.
 */
function hiddenLayer() {
	return [pointerEvents(), visibility("hidden")];
}

/** Props for {@link PageLink}: a page link's attributes and which way it points. */
type PageLinkProps = SelectionBar.PageLinkProps & {
	rel: "prev" | "next";
};

/**
 * Renders a previous or next page link as a square icon target; without `href` it is a
 * disabled placeholder that keeps the pair in place on the first and last pages.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 */
function PageLink(handle: Handle<PageLinkProps>) {
	return () => {
		let { rel, children, mix, ...rest } = handle.props;
		let href = rest.href;
		return (
			<a
				rel={href ? rel : undefined}
				aria-disabled={href ? undefined : "true"}
				title={rest["aria-label"]}
				data-slot={`selection-bar-${rel}`}
				{...rest}
				mix={mergeMix(
					[
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						justify("center"),
						is(7),
						bs(7),
						rounded("md"),
						fg("neutral"),
						hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
						focusVisible(outline({ color: "brand.ring", offset: 2 })),
						when('&[aria-disabled="true"]', [opacity(40), pointerEvents()]),
					],
					mix,
				)}
			>
				{children}
			</a>
		);
	};
}

/**
 * The island inside the bar: a visually hidden status region that announces the count, and
 * the behavior that counts checked rows in `target`, morphs the bar, clears on Escape and
 * runs an action on its key. Load `@sdxc/ui/app/selection-bar` in the browser entry.
 *
 * @example <SelectionBarController target="monitors" selected="{count} selected" cleared="Selection cleared" />
 */
export const SelectionBarController: EntryComponent<SelectionBar.ControllerProps> = clientEntry(
	"@sdxc/ui/app/selection-bar#SelectionBarController",
	function SelectionBarController(handle: Handle<SelectionBar.ControllerProps>) {
		return () => {
			let { target, selected, cleared, locale } = handle.props;
			return (
				<span
					role="status"
					data-slot="selection-bar-status"
					mix={[visuallyHidden(), selectionBarSync({ target, selected, cleared, locale })]}
				/>
			);
		};
	},
);
