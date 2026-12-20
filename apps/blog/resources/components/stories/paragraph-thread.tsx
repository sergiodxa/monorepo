/**
 * The body of the paragraph comments panel: a frame of the thread for whichever paragraph's
 * button opened the panel. A paragraph with comments opens on the thread every reader shares,
 * which the edge caches; one without opens straight on the reader's form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, Frame } from "remix/component";

/** Props of {@link ParagraphThread}, serialized into the page for hydration. */
export type ParagraphThreadProps = {
	/** The panel's dialog, which each paragraph's button opens through its `commandfor`. */
	dialogId: string;
	/** The chapter's thread page, which a paragraph's frame asks with `?block=`. */
	href: string;
};

/** The thread a paragraph's button asks for: its count says whether to open on the form. */
function paragraphSrc(href: string, button: HTMLElement): string | null {
	let anchor = button.dataset.block;
	if (!anchor) return null;
	let params = new URLSearchParams({ block: anchor, frame: "" });
	if (!button.dataset.count) {
		params.set("you", "");
		params.set("focus", "compose");
	}
	return `${href}?${params}`;
}

/**
 * Puts the cursor in the comment box of a thread already in `dialog`, or on "Sign in to comment"
 * for a signed-out reader. A thread still loading takes the cursor there itself once it arrives.
 */
function focusComposer(dialog: HTMLDialogElement): void {
	let field = dialog.querySelector<HTMLElement>(
		".comment-composer textarea, .comment-composer [id^='sign-in-']",
	);
	field?.focus();
}

/**
 * Follows the panel's opening: the Command Invoker event names the paragraph's button, and in a
 * browser without command invokers a click on the button opens the panel itself.
 */
export const ParagraphThread = clientEntry(
	import.meta.url,
	function ParagraphThread(handle: Handle<ParagraphThreadProps>) {
		let src: string | null = null;

		/**
		 * Shows the thread of the paragraph `button` belongs to, marking the paragraph in the page
		 * while the panel is open. A paragraph nobody has commented on yet opens with the cursor in
		 * the box, the thread reopened as well as one just loaded.
		 */
		function open(dialog: HTMLDialogElement, button: unknown): void {
			if (!(button instanceof HTMLElement)) return;
			for (let marked of document.querySelectorAll("[data-commenting]")) {
				marked.removeAttribute("data-commenting");
			}
			button.parentElement?.setAttribute("data-commenting", "");
			src = paragraphSrc(handle.props.href, button);
			void handle.update();
			if (!button.dataset.count) requestAnimationFrame(() => focusComposer(dialog));
		}

		handle.queueTask(() => {
			let dialog = document.getElementById(handle.props.dialogId);
			if (!(dialog instanceof HTMLDialogElement)) return;
			let signal = handle.signal;
			dialog.addEventListener(
				"close",
				() => document.querySelector("[data-commenting]")?.removeAttribute("data-commenting"),
				{ signal },
			);
			dialog.addEventListener("command", (event) => open(dialog, Reflect.get(event, "source")), {
				signal,
			});
			if ("commandForElement" in HTMLButtonElement.prototype) return;
			document.addEventListener(
				"click",
				(event) => {
					let button =
						event.target instanceof Element ? event.target.closest(".block-comments") : null;
					if (button === null) return;
					dialog.showModal();
					open(dialog, button);
				},
				{ signal },
			);
		});

		return () =>
			src === null ? null : (
				<Frame
					key={src}
					src={src}
					fallback={
						<div class="comment-skeleton" role="status" aria-label="Loading comments">
							<span>
								<i />
							</span>
							<span>
								<i />
							</span>
						</div>
					}
				/>
			);
	},
);
