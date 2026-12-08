/**
 * A thin rule across the top of the window that fills as the reader scrolls a long text. It
 * runs on the browser's scroll timeline, so it takes no script, and it stays out of the page
 * where scroll-driven animation is unsupported.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { animation } from "@sdxc/u/animation";
import { mergeMix, raw } from "@sdxc/u/general";
import { supports } from "@sdxc/u/responsive";

/** The feature the rule needs; without it the rule stays hidden rather than sitting empty. */
const SUPPORTED = "(animation-timeline: scroll())";

/** The scroller the rule follows when none is named: the page itself. */
const DEFAULT_SCROLLER: ReadingProgress.Scroller = "root";

/**
 * Prop types for {@link ReadingProgress}.
 */
export namespace ReadingProgress {
	/** Whose scrolling the rule follows: the page's, or the nearest scrolling ancestor's. */
	export type Scroller = "root" | "nearest";

	/**
	 * The custom properties the rule reads, set on it through `mix` or `style`; each falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The rule's colour. */
		"--ui-reading-progress-color"?: string;
		/** The rule's thickness; 3px by default. */
		"--ui-reading-progress-size"?: string;
		/** How far from the top it sits, such as under a sticky header; 0 by default. */
		"--ui-reading-progress-top"?: string;
		/** Its stacking order over the page; 20 by default. */
		"--ui-reading-progress-z-index"?: string;
	}

	/** Every native `<div>` attribute, plus the scroller it follows. */
	export interface Props extends TagProps<"div"> {
		/** @default "root" */
		scroller?: Scroller;
	}
}

/**
 * Renders the rule fixed to the top of the viewport, hidden from assistive tech since the
 * scroll position already tells the reader where they are. Drop it anywhere on the page.
 *
 * @param handle Runtime handle carrying the rule's props.
 * @returns The render function producing the rule.
 * @example <ReadingProgress />
 * @example <ReadingProgress style={{ "--ui-reading-progress-top": "3.5rem" }} />
 */
export function ReadingProgress(handle: Handle<ReadingProgress.Props>) {
	return () => {
		let { mix, scroller, ...rest } = handle.props;
		let source = scroller ?? DEFAULT_SCROLLER;
		return (
			<div
				aria-hidden="true"
				data-slot="reading-progress"
				data-scroller={source}
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "none",
							position: "fixed",
							insetBlockStart: "var(--ui-reading-progress-top, 0)",
							insetInline: "0",
							blockSize: "var(--ui-reading-progress-size, 3px)",
							backgroundColor: "var(--ui-reading-progress-color, var(--ui-brand-bg-solid))",
							transformOrigin: "0 50%",
							zIndex: "var(--ui-reading-progress-z-index, 20)",
							pointerEvents: "none",
							"&:dir(rtl)": { transformOrigin: "100% 50%" },
							[`@supports ${SUPPORTED}`]: { display: "block" },
						}),
						supports(SUPPORTED, [
							animation("ui-reading-progress", {
								keyframes: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
								duration: "auto",
								easing: "linear",
								fillMode: "both",
								timeline: `scroll(${source} block)`,
							}),
						]),
					],
					mix,
				)}
			/>
		);
	};
}
