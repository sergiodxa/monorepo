/**
 * The comment box as a thread first shows it, before the reader's own form loads: the same box,
 * button and hint, at the same size, so swapping in the real form moves nothing on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

/** The hint under every comment box, the same in the stand-in and the form. */
export const COMMENT_HINT = "Plain text. Wrap spoilers in ||double bars||. Links wait for review.";

/** Props of {@link ComposerShell}. */
export interface ComposerShellProps {
	/** The thread's own page, which "Post comment" links to where no script runs; `null` makes it a button. */
	href: string | null;
	/** Whether the reader's form is on its way, which keeps the button busy. */
	busy: boolean;
}

/** A stand-in comment box with the form's look: focusing it is what loads the real form. */
export function ComposerShell(handle: Handle<ComposerShellProps>) {
	return () => {
		let { href, busy } = handle.props;
		return (
			<div class="comment-form comment-shell">
				<textarea
					rows={3}
					placeholder="Write a comment…"
					aria-label="Your comment"
					readOnly
				></textarea>
				<div class="comment-buttons">
					{href === null ? (
						<button
							type="button"
							class="comment-shell-post"
							disabled={busy}
							aria-busy={busy ? "true" : undefined}
						>
							Post comment
						</button>
					) : (
						<a class="comment-shell-post" href={href}>
							Post comment
						</a>
					)}
				</div>
				<p class="comment-hint">{COMMENT_HINT}</p>
			</div>
		);
	};
}
