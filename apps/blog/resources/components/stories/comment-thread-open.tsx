/**
 * The "Write a comment" and "Reply" buttons of a published comment thread, the one every reader
 * shares and the edge caches. Pressing one reloads only that thread's frame as the reader sees
 * it: their own comments with Edit and Delete, and the form, with the cursor in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, on } from "remix/component";

/** Props of {@link CommentThreadOpen}, serialized into the thread for hydration. */
export type CommentThreadOpenProps = {
	/** The reader's version of the thread, naming what the cursor goes into. */
	src: string;
	label: string;
	className: string;
};

/**
 * Swaps the published thread for the reader's own in place, keeping the button busy until it
 * arrives; a failed load leaves the published thread up so the reader can press it again.
 */
export const CommentThreadOpen = clientEntry(
	import.meta.url,
	function CommentThreadOpen(handle: Handle<CommentThreadOpenProps>) {
		let busy = false;

		/** Loads the reader's thread into the frame this button sits in. */
		async function open(): Promise<void> {
			busy = true;
			void handle.update();
			try {
				await handle.frame.reload({ src: handle.props.src });
			} catch {
				busy = false;
				void handle.update();
			}
		}

		return () => (
			<button
				type="button"
				class={handle.props.className}
				disabled={busy}
				aria-busy={busy ? "true" : undefined}
				mix={on("click", () => void open())}
			>
				{handle.props.label}
			</button>
		);
	},
);
