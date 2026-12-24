/**
 * The sign that a window goes on below its edge, for a page too small to show it whole. It stays over
 * the lower edge while there is something left to scroll to, and leaves once the end is in sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** An arrow pointing down, lit along its upper edge. */
const ARROW = {
	grid: ["wwwwwwwww", ".ggggggg.", "..ggggg..", "...ggg...", "....d...."],
	palette: { w: "#fff4b8", g: INK.gold, d: "#c08838" },
} as const;

/** How much of the end can be out of sight and still count as seen, in CSS pixels. */
const SLACK = 8;

/** Goes last inside the element that scrolls, and follows how far it is from its end. */
export function More(handle: Handle) {
	let isBelow = false;

	/** Watches the end of what scrolls. */
	function watch(end: HTMLElement, signal: AbortSignal): void {
		let observer = new IntersectionObserver(
			([entry]) => {
				let isHidden = entry!.rootBounds === null || entry!.rootBounds.height === 0;
				let next = !isHidden && !entry!.isIntersecting;
				if (next === isBelow) return;
				isBelow = next;
				void handle.update();
			},
			{ root: end.parentElement, rootMargin: `0px 0px ${SLACK}px 0px` },
		);
		observer.observe(end);
		signal.addEventListener("abort", () => observer.disconnect());
	}

	return () => (
		<>
			<div
				data-more
				hidden={!isBelow}
				aria-hidden="true"
				mix={css({
					position: "sticky",
					insetBlockEnd: "0",
					zIndex: "2",
					blockSize: "0",
					pointerEvents: "none",
				})}
			>
				<span
					mix={css({
						position: "absolute",
						insetBlockEnd: px(5),
						insetInlineStart: "50%",
						translate: "-50% 0",
						padding: `${px(3)} ${px(5)}`,
						background: INK.well,
						outline: `${px(1)} solid ${INK.gold}`,
					})}
				>
					<PixelIcon grid={ARROW.grid} palette={ARROW.palette} />
				</span>
			</div>
			<div mix={[css({ blockSize: "1px", marginBlockStart: "-1px" }), ref(watch)]} />
		</>
	);
}
