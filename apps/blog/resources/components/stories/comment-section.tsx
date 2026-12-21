/**
 * The places comments load into on a cached reading page: the section at the end, a frame of
 * the thread every reader shares that loads as they near it, and the dialog a paragraph's thread
 * opens in. Both are the same for every reader, so the page around them stays cached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Frame } from "remix/component";

import { ComposerShell } from "~/resources/components/stories/composer-shell";
import { ParagraphThread } from "~/resources/components/stories/paragraph-thread";

/** The script that draws each paragraph's comment button and count. */
const COMMENTS_SCRIPT = "/js/story-comments.js";

/** The dialog's id, which every paragraph's "Comment" button names as its `commandfor`. */
export const PARAGRAPH_COMMENTS_ID = "paragraph-comments";

/** Props of {@link CommentSection}. */
export interface CommentSectionProps {
	/** The thread's own page, which the frame asks for as a fragment with `?frame`. */
	href: string;
}

/**
 * The comment section at the end of a story or chapter page. Until the frame loads it shows the
 * thread's heading and comment box at their loaded size, so nothing moves when the thread comes
 * in; where no script runs, "Post comment" leads to the thread's own page and its plain forms.
 */
export function CommentSection(handle: Handle<CommentSectionProps>) {
	return () => (
		<>
			<section id="comments" class="story-comments" aria-label="Comments">
				<Frame
					name="comments"
					src={`${handle.props.href}?frame`}
					loading="lazy"
					fallback={
						<div class="comment-placeholder">
							<h2>Comments</h2>
							<div class="comment-composer">
								<ComposerShell href={handle.props.href} busy={false} />
							</div>
						</div>
					}
				/>
			</section>
			<script type="module" src={COMMENTS_SCRIPT}></script>
		</>
	);
}

/**
 * The dialog a paragraph's thread opens in: a side panel on wide screens and a sheet on phones,
 * so the reader never loses their place. Its frame loads when a paragraph's button opens it.
 */
export function ParagraphComments(handle: Handle<{ href: string }>) {
	return () => (
		<dialog
			id={PARAGRAPH_COMMENTS_ID}
			class="paragraph-comments"
			aria-label="Comments on this paragraph"
		>
			<form method="dialog" class="paragraph-comments-close">
				<button type="submit" aria-label="Close comments"></button>
			</form>
			<div class="paragraph-comments-body">
				<ParagraphThread dialogId={PARAGRAPH_COMMENTS_ID} href={handle.props.href} />
			</div>
		</dialog>
	);
}
