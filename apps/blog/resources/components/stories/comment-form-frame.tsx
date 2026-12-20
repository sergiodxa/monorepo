/**
 * Sends a comment form inside a thread's frame by reloading only that frame with the form's
 * fields, so posting, replying, editing or deleting never reloads the chapter around it. The
 * form is a plain `POST` that works the same before this island loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** Props of {@link CommentFormFrame}, serialized into the thread for hydration. */
export type CommentFormFrameProps = {
	/** What the submit button reads while the thread reloads, such as "Posting…". */
	busyLabel: string;
};

/**
 * Takes over the submit of the form it sits in: the browser checks the fields as usual, then
 * the frame reloads with them and the form resets to what the thread answers: an empty box, or
 * the text of a refused comment. Its edit or reply folds away unless the thread kept it open; a
 * failed send gives the button back with the text still in the form.
 */
export const CommentFormFrame = clientEntry(
	import.meta.url,
	function CommentFormFrame(handle: Handle<CommentFormFrameProps>) {
		/** Sends `form` through the frame, marking `submitter` busy until the thread answers. */
		async function send(form: HTMLFormElement, submitter: HTMLButtonElement | null) {
			let body = new FormData(form, submitter);
			let label = submitter?.textContent ?? "";
			if (submitter) {
				submitter.disabled = true;
				submitter.textContent = handle.props.busyLabel;
			}
			form.setAttribute("aria-busy", "true");
			try {
				let action = form.closest("details");
				await handle.frame.reload({ src: form.action, method: "post", body });
				if (form.isConnected) form.reset();
				if (action?.isConnected && !action.hasAttribute("data-keep-open")) action.open = false;
			} catch {
				form.removeAttribute("aria-busy");
				if (submitter) {
					submitter.disabled = false;
					submitter.textContent = label;
				}
			}
		}

		return () => (
			<span
				hidden
				mix={ref((node, signal) => {
					let form = node.closest("form");
					form?.addEventListener(
						"submit",
						(event) => {
							event.preventDefault();
							let submitter = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
							void send(form, submitter);
						},
						{ signal },
					);
				})}
			/>
		);
	},
);
