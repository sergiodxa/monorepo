/**
 * Keeps a paragraph's margin button in step with its thread: each time the thread loads or a
 * comment in it is posted or deleted, the button shows the count the thread just rendered, so
 * the margin never waits for the next page load to change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/** Props of {@link ParagraphCount}, serialized into the thread for hydration. */
export type ParagraphCountProps = {
	/** The paragraph's anchor, which its margin button names in `data-block`. */
	anchor: string;
	count: number;
};

/** How the button reads to a screen reader, in step with the number it shows. */
function buttonLabel(count: number): string {
	if (count === 0) return "Comment on this paragraph";
	return count === 1 ? "1 comment on this paragraph" : `${count} comments on this paragraph`;
}

/** Writes the thread's count onto the paragraph's button after every render of the thread. */
export const ParagraphCount = clientEntry(
	import.meta.url,
	function ParagraphCount(handle: Handle<ParagraphCountProps>) {
		return () => {
			let { anchor, count } = handle.props;
			handle.queueTask(() => {
				let button = document.querySelector<HTMLElement>(
					`.block-comments[data-block="${CSS.escape(anchor)}"]`,
				);
				if (button === null) return;
				if (count > 0) button.dataset.count = String(count);
				else delete button.dataset.count;
				button.setAttribute("aria-label", buttonLabel(count));
			});
			return <span hidden />;
		};
	},
);
