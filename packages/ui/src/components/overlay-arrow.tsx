/**
 * A small pointer glyph anchoring an overlay surface — a popover, a menu, a
 * tooltip — visually back to the trigger it floats beside. It renders as an
 * absolutely positioned host holding whatever arrow shape a consumer draws
 * as its child (typically an inline `<svg>`), oriented and offset by the
 * `data-placement` attribute contract.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { fill } from "@sdxc/u/color";
import { pointerEvents, raw, mergeMix } from "@sdxc/u/general";
import { absolute, flex, items, justify } from "@sdxc/u/layout";

/**
 * Side of the overlay {@link OverlayArrow} attaches to when `placement` is
 * left unset. Matches the side an overlay renders on when its own placement
 * request goes unanswered by the positioning engine.
 */
const DEFAULT_PLACEMENT: OverlayArrow.Placement = "bottom";

/**
 * `aria-hidden="true"` applied through {@link attrs} unless a consumer
 * overrides it, keeping the purely decorative pointer glyph out of the
 * accessibility tree.
 */
const DEFAULT_ARIA_HIDDEN = "true";

/** How far the glyph stands out from the edge it attaches to: its own height unless a surface sets it. */
const OFFSET = "var(--ui-overlay-arrow-offset, 100%)";

/**
 * Where the arrow sits on a surface rendered on each side of its trigger, and the turn that
 * points it back. Every side sets the same properties, so one replaces another whole.
 */
const ATTACHMENTS = {
	top: {
		inset: "auto 0 0 0",
		inlineSize: "auto",
		translate: `0 ${OFFSET}`,
		rotate: "none",
	},
	bottom: {
		inset: "0 0 auto 0",
		inlineSize: "auto",
		translate: `0 calc(${OFFSET} * -1)`,
		rotate: "180deg",
	},
	left: { inset: "0 auto 0 100%", inlineSize: "max-content", translate: "none", rotate: "-90deg" },
	right: { inset: "0 100% 0 auto", inlineSize: "max-content", translate: "none", rotate: "90deg" },
} as const;

/** The space a popover leaves toward its trigger, the depth its arrow has to draw in. */
const GAP = "var(--ui-popover-offset, 0.5rem)";

/** What the glyph moves by inside the gap to stand out as far as {@link OFFSET} says. */
const SHIFT = `calc(${OFFSET} - 100%)`;

/**
 * Sizes the arrow to a popover's gap, less the margin the popover has on its far side: zero at
 * rest, and the whole gap once flipped, so the arrow closes instead of pointing away.
 */
const CLOSES_ON_FLIP = {
	'[popover] > &[data-placement^="top"]': {
		inset: `100% 0 calc(${GAP} * -1) 0`,
		marginBlockStart: "inherit",
		translate: "none",
		alignItems: "flex-start",
		overflow: "clip",
		"& > *": { flexShrink: "0", translate: `0 ${SHIFT}` },
	},
	'[popover] > &[data-placement^="bottom"]': {
		inset: `calc(${GAP} * -1) 0 100% 0`,
		marginBlockEnd: "inherit",
		translate: "none",
		alignItems: "flex-start",
		overflow: "clip",
		"& > *": { flexShrink: "0", translate: `0 ${SHIFT}` },
	},
	'[popover] > &[data-placement^="left"]': {
		inset: `0 calc(${GAP} * -1) 0 100%`,
		inlineSize: "auto",
		marginLeft: "inherit",
		rotate: "none",
		justifyContent: "left",
		overflow: "clip",
		"& > *": { flexShrink: "0", rotate: "-90deg" },
	},
	'[popover] > &[data-placement^="right"]': {
		inset: `0 100% 0 calc(${GAP} * -1)`,
		inlineSize: "auto",
		marginRight: "inherit",
		rotate: "none",
		justifyContent: "right",
		overflow: "clip",
		"& > *": { flexShrink: "0", rotate: "90deg" },
	},
} as const;

/**
 * Attaches the arrow by its placement, and to the opposite edge while the popover around it is
 * flipped to stay in view. A browser whose popovers hide that from their content closes it.
 */
const ATTACHMENT_STYLES = {
	'&[data-placement^="top"]': ATTACHMENTS.top,
	'&[data-placement^="bottom"]': ATTACHMENTS.bottom,
	'&[data-placement^="left"]': ATTACHMENTS.left,
	'&[data-placement^="right"]': ATTACHMENTS.right,
	"@container anchored(fallback: flip-block) or anchored(fallback: flip-block flip-inline)": {
		'&[data-placement^="top"]': ATTACHMENTS.bottom,
		'&[data-placement^="bottom"]': ATTACHMENTS.top,
	},
	"@container anchored(fallback: flip-inline) or anchored(fallback: flip-block flip-inline)": {
		'&[data-placement^="left"]': ATTACHMENTS.right,
		'&[data-placement^="right"]': ATTACHMENTS.left,
	},
	"@supports not (container-type: anchored)": CLOSES_ON_FLIP,
};

/**
 * Prop types for {@link OverlayArrow}.
 */
export namespace OverlayArrow {
	/**
	 * Side (and, for the four corner variants, alignment) of the trigger an
	 * overlay renders relative to. {@link OverlayArrow} reads only the leading
	 * segment; the `-start`/`-end` suffix carries no visual effect on the arrow.
	 */
	export type Placement =
		| "top"
		| "top-start"
		| "top-end"
		| "bottom"
		| "bottom-start"
		| "bottom-end"
		| "left"
		| "left-start"
		| "left-end"
		| "right"
		| "right-start"
		| "right-end";

	/**
	 * Every native `<div>` attribute, plus the `mix` passthrough, plus the
	 * `placement` that drives which edge of the overlay the arrow attaches to.
	 */
	export interface Props extends TagProps<"div"> {
		/**
		 * Side of the trigger the overlay renders on. Defaults to
		 * {@link DEFAULT_PLACEMENT}.
		 */
		placement?: Placement;
	}
}

/**
 * Renders a decorative pointer glyph, rotating to point back at the trigger
 * from whichever edge the overlay attaches to. `"left"`/`"right"` name a
 * physical viewport side, so the arrow keeps attaching there under any `dir`.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the arrow's markup.
 * @example
 * <Popover>
 * 	<OverlayArrow placement="bottom">
 * 		<svg width={12} height={12} viewBox="0 0 12 12">
 * 			<path d="M0 0 L6 6 L12 0" />
 * 		</svg>
 * 	</OverlayArrow>
 * 	{content}
 * </Popover>
 */
export function OverlayArrow(handle: Handle<OverlayArrow.Props>) {
	return () => {
		let { placement, mix, ...rest } = handle.props;
		let resolvedPlacement = placement ?? DEFAULT_PLACEMENT;

		return (
			<div
				data-slot="overlay-arrow"
				data-placement={resolvedPlacement}
				{...rest}
				mix={mergeMix(
					[
						attrs({ "aria-hidden": DEFAULT_ARIA_HIDDEN }),
						absolute(),
						/**
						 * The host spans the whole edge it attaches to, so centring the glyph inside it
						 * is what puts the point under the trigger the surface is anchored to.
						 */
						flex(),
						items("center"),
						justify("center"),
						fill("neutral.tint"),
						pointerEvents(),
						raw(ATTACHMENT_STYLES),
					],
					mix,
				)}
			/>
		);
	};
}
