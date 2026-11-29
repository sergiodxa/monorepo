/**
 * Live preview for `ReviewThread`: an open conversation on a line of a pull request, a
 * question and its answer above the reply box and Resolve, both plain forms that post to the
 * example's thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { ReviewThread } from "@sdxc/ui/app/review-thread";

import {
	PULL,
	THREAD_COMMENTS,
	THREAD_LABELS,
	ThreadComments,
} from "~/resources/components/previews/diff";

/** The source the page shows, matching the markup below apart from the preview's width. */
const CODE = `<Frame name="thread-1841" src="/acme/delta/pull/412/threads/1841">
	<ReviewThread
		frame="thread-1841"
		labels={{
			reply: "Reply",
			replyPlaceholder: "Reply…",
			resolve: "Resolve conversation",
			unresolve: "Unresolve conversation",
			suggestion: "Suggested change",
			applySuggestion: "Apply suggestion",
			columns,
		}}
	>
		<ReviewThread.Comments>
			<Timeline.Comment id="discussion_r1841">
				<Timeline.Avatar><Avatar>…</Avatar></Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>ana</Timeline.Actor>
							<Timeline.Description>commented</Timeline.Description>
							<Timeline.Time>yesterday</Timeline.Time>
						</Timeline.Line>
					</Timeline.Header>
					<Timeline.Body><p>…</p></Timeline.Body>
				</Timeline.Card>
			</Timeline.Comment>
		</ReviewThread.Comments>
		<ReviewThread.Footer>
			<ReviewThread.Reply action="/acme/delta/pull/412/threads/1841/replies">
				<input type="hidden" name="csrf" value={token} />
			</ReviewThread.Reply>
			<ReviewThread.Resolve action="/acme/delta/pull/412/threads/1841/resolve">
				<input type="hidden" name="csrf" value={token} />
			</ReviewThread.Resolve>
		</ReviewThread.Footer>
	</ReviewThread>
</Frame>`;

/** What the preview registry reads: the source to show, and the thread to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("48rem")]}>
			<ReviewThread id="preview-review-thread" labels={THREAD_LABELS}>
				<ThreadComments comments={THREAD_COMMENTS} />
				<ReviewThread.Footer>
					<ReviewThread.Reply action={`${PULL}/threads/1841/replies`} />
					<ReviewThread.Resolve action={`${PULL}/threads/1841/resolve`} />
				</ReviewThread.Footer>
			</ReviewThread>
		</div>
	),
};
