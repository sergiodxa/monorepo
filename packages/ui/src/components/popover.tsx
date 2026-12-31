/**
 * A floating surface anchored to whatever element opened it, built entirely
 * on the native Popover API: the host carries the `popover` attribute and
 * opens through `popovertarget` or a Command Invoker (`commandfor`/
 * `command="toggle-popover"`) elsewhere on the page, with no positioning
 * logic running in script. Placement rides CSS anchor positioning, using
 * the invoker relationship as an implicit anchor and the `data-placement`
 * attribute to pick which `position-area` it resolves against.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { raw, mergeMix } from "@sdxc/u/general";
import { flex, flexCol, inset, positionArea, positionTryFallbacks } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, marginLeft, marginRight, mbe, mbs, minBs } from "@sdxc/u/size";
import { data, when } from "@sdxc/u/state";

import type { AnchorPlacement } from "../utils/placement.js";

import { floatingSurface } from "../styles/floating-surface.js";

/**
 * Side of the anchor {@link Popover} renders against when `placement` is
 * left unset.
 */
const DEFAULT_PLACEMENT: Popover.Placement = "bottom";

/**
 * `popover` attribute mode applied when a consumer leaves it unset, giving
 * the host light-dismiss behavior: it closes on outside click or Escape, and
 * showing it closes any other `"auto"` popover already open.
 */
const DEFAULT_MODE: NonNullable<Popover.Props["popover"]> = "auto";

/** Matches a popover that holds an `OverlayArrow`, which draws outside the popover's own box. */
const HAS_ARROW = ':has(> [data-slot="overlay-arrow"])';

/** Matches a popover whose content is a block that can scroll in the popover's place. */
const HAS_BLOCK = ":has(> :is(div, form, ul, ol, dl, p, section, article, nav, fieldset))";

/**
 * Prop types for {@link Popover}.
 */
export namespace Popover {
	/**
	 * Side of the anchor the host renders against, and, for the four corner
	 * variants, which anchor edge it aligns to along the perpendicular axis.
	 * Each name is a physical viewport side, fixed under any `dir` value.
	 */
	export type Placement = AnchorPlacement;

	/**
	 * Every native `<div>` attribute, plus the `mix` passthrough, with `id`
	 * narrowed to required, since `popovertarget`, `commandfor`, and the host's
	 * own implicit CSS anchor reference all target it by that id.
	 */
	export interface Props extends Omit<TagProps<"div">, "id" | "popover"> {
		/** Stable id an invoker elsewhere on the page targets to open this host. */
		id: string;
		/**
		 * `popover` attribute mode: `"auto"` dismisses on outside click or Escape
		 * and closes sibling `"auto"` popovers when shown; `"hint"` layers over an
		 * open one without closing it; `"manual"` closes only when hidden explicitly.
		 *
		 * @default {@link DEFAULT_MODE}
		 */
		popover?: "auto" | "hint" | "manual";
		/** Side of the anchor to render against. Defaults to {@link DEFAULT_PLACEMENT}. */
		placement?: Placement;
		/** The popover's content. */
		children: RemixNode;
	}
}

/**
 * Renders the floating surface itself: a `popover`-attributed `<div>`
 * positioned via CSS anchor positioning. The invoker that opens it becomes
 * the implicit anchor its `position-area` resolves against.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the surface's markup.
 * @example
 * <button commandfor="account-menu" command="toggle-popover">{t("nav.account")}</button>
 * <Popover id="account-menu" placement="bottom-start">
 * 	<p>{t("nav.accountMenu.body")}</p>
 * </Popover>
 * @example
 * <Popover id="filters" placement="top" mix={[fade({ duration: durations.normal })]}>
 * 	<OverlayArrow placement="top">
 * 		<svg width={12} height={12} viewBox="0 0 12 12">
 * 			<path d="M0 0 L6 6 L12 0" />
 * 		</svg>
 * 	</OverlayArrow>
 * 	{content}
 * </Popover>
 */
export function Popover(handle: Handle<Popover.Props>) {
	return () => {
		let { id, popover, placement, children, mix, ...rest } = handle.props;
		let resolvedMode = popover ?? DEFAULT_MODE;
		let resolvedPlacement = placement ?? DEFAULT_PLACEMENT;

		return (
			<div
				id={id}
				popover={resolvedMode}
				data-placement={resolvedPlacement}
				{...rest}
				mix={mergeMix(
					[
						floatingSurface(),
						m("0"),
						inset("auto"),
						when('&[data-placement^="top"]', mbe("var(--ui-popover-offset, 0.5rem)")),
						when('&[data-placement^="bottom"]', mbs("var(--ui-popover-offset, 0.5rem)")),
						when('&[data-placement^="left"]', marginRight("var(--ui-popover-offset, 0.5rem)")),
						when('&[data-placement^="right"]', marginLeft("var(--ui-popover-offset, 0.5rem)")),
						positionTryFallbacks("flip-block", "flip-inline", "flip-block flip-inline"),
						/**
						 * A corner placement aligns one pair of edges and grows away from it, so the surface
						 * occupies the anchor's own track and spans the one beyond it, flush with the anchor's edge.
						 */
						data("placement", "top", positionArea("top")),
						data("placement", "top-start", positionArea("top span-right")),
						data("placement", "top-end", positionArea("top span-left")),
						data("placement", "bottom", positionArea("bottom")),
						data("placement", "bottom-start", positionArea("bottom span-right")),
						data("placement", "bottom-end", positionArea("bottom span-left")),
						data("placement", "left", positionArea("left")),
						data("placement", "left-start", positionArea("left span-bottom")),
						data("placement", "left-end", positionArea("left span-top")),
						data("placement", "right", positionArea("right")),
						data("placement", "right-start", positionArea("right span-bottom")),
						data("placement", "right-end", positionArea("right span-top")),
						/** Lets an arrow follow the surface to whichever side it is flipped to. */
						raw({ containerType: "anchored" }),
						/**
						 * A scrolling box clips an arrow standing outside it, so a surface with one hands its
						 * scrolling to the content: capped by a consumer's max size, the content shrinks and scrolls.
						 */
						when(`&${HAS_ARROW}`, overflow("visible")),
						when(`&:popover-open:not([popover="hint"])${HAS_ARROW}${HAS_BLOCK}`, [
							flex(),
							flexCol(),
							when('& > :not([data-slot="overlay-arrow"])', [minBs(0), overflow("auto")]),
						]),
						/**
						 * Layout parts on this surface set `display` and beat the UA's closed `display: none`, so
						 * the closed state is important to outrank a consumer's later sublayer. A `"hint"` surface
						 * reveals itself from CSS state on its trigger, so it keeps its own hidden state.
						 */
						when('&:not(:popover-open):not([popover="hint"])', raw({ display: "none !important" })),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}
