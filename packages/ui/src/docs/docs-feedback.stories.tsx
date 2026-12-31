/**
 * The question at the foot of a page as it first reads, after a vote opens the note, and once it is
 * sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { DocsFeedback } from "./docs-feedback.js";

/** The block in one state; `voted` presses "No" as the story loads, which opens the note. */
function PageFeedback(handle: Handle<{ state?: DocsFeedback.State; voted?: boolean }>) {
	return () => (
		<DocsFeedback state={handle.props.state}>
			<DocsFeedback.Thanks>Thanks for the feedback.</DocsFeedback.Thanks>
			<DocsFeedback.Form action="/docs/feedback" page="/docs/alerts">
				<DocsFeedback.Vote>
					<DocsFeedback.Question>Was this page helpful?</DocsFeedback.Question>
					<DocsFeedback.Choices>
						<DocsFeedback.Choice value="yes">Yes</DocsFeedback.Choice>
						<DocsFeedback.Choice value="no" data-story-press={handle.props.voted ? "" : undefined}>
							No
						</DocsFeedback.Choice>
					</DocsFeedback.Choices>
				</DocsFeedback.Vote>
				<DocsFeedback.Note>
					<DocsFeedback.NoteField>Anything we could add? (optional)</DocsFeedback.NoteField>
					<DocsFeedback.Send>Send feedback</DocsFeedback.Send>
				</DocsFeedback.Note>
			</DocsFeedback.Form>
		</DocsFeedback>
	);
}

export default {
	question: () => <PageFeedback />,
	voted: () => <PageFeedback voted />,
	sent: () => <PageFeedback state="sent" />,
} satisfies Stories;
