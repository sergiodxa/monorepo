/**
 * The comment box and "Reply" buttons of a published comment thread, the one every reader shares
 * and the edge caches. Using one reloads only that thread's frame as the reader sees it: their
 * own comments with Edit and Delete, and the form, with the cursor in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, on } from "remix/component";

import { ComposerShell } from "~/resources/components/stories/composer-shell";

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

/** Props of {@link CommentComposeOpen}, serialized into the thread for hydration. */
export type CommentComposeOpenProps = {
	/** The reader's version of the thread, with the cursor in its comment box. */
	src: string;
};

/**
 * The published thread's comment box: a stand-in shaped like the form, which loads the reader's
 * own thread in place as soon as they focus or press it, so the box is always on the page.
 */
export const CommentComposeOpen = clientEntry(
	import.meta.url,
	function CommentComposeOpen(handle: Handle<CommentComposeOpenProps>) {
		let busy = false;

		/** Loads the reader's thread once; a failed load lets the next focus try again. */
		async function open(): Promise<void> {
			if (busy) return;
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
			<div
				class="comment-shell-open"
				mix={[on("focusin", () => void open()), on("click", () => void open())]}
			>
				<ComposerShell href={null} busy={busy} />
			</div>
		);
	},
);
