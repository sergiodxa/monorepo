/**
 * Puts the reader where a thread's reload meant them to be: the cursor in the box they asked to
 * write in, and the comment they just sent or changed in view. The thread names both by id, so
 * the reload that brings it decides, and nothing is kept between reloads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** Props of {@link CommentFocus}, serialized into the thread for hydration. */
export type CommentFocusProps = {
	/** The id of the field the cursor goes into. */
	focus?: string;
	/** The id of the comment brought into view, which the cursor then leaves in place. */
	reveal?: string;
};

/** Acts once, on the frame that just arrived, after its markup is in the document. */
export const CommentFocus = clientEntry(
	import.meta.url,
	function CommentFocus(handle: Handle<CommentFocusProps>) {
		/** Scrolls to the named comment, then moves the cursor without scrolling away from it. */
		function arrive(): void {
			let shown = handle.props.reveal ? document.getElementById(handle.props.reveal) : null;
			shown?.scrollIntoView({ block: "center", behavior: "smooth" });
			let field = handle.props.focus ? document.getElementById(handle.props.focus) : null;
			field?.focus({ preventScroll: shown !== null });
		}

		return () => <span hidden mix={ref(() => requestAnimationFrame(arrive))} />;
	},
);
