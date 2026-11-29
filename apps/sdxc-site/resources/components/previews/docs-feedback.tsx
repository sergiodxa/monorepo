/**
 * Live preview for `DocsFeedback`: the quiet vote at a page's foot, which reveals a note
 * after a choice, beside the thank-you the server renders once the form is posted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { DocsFeedback } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<DocsFeedback state={sent ? "sent" : "idle"}>
	<DocsFeedback.Thanks>Thanks for the feedback.</DocsFeedback.Thanks>
	<DocsFeedback.Form action="/docs/feedback" page="/docs/alerts">
		<DocsFeedback.Vote>
			<DocsFeedback.Question>Was this page helpful?</DocsFeedback.Question>
			<DocsFeedback.Choices>
				<DocsFeedback.Choice value="yes">Yes</DocsFeedback.Choice>
				<DocsFeedback.Choice value="no">No</DocsFeedback.Choice>
			</DocsFeedback.Choices>
		</DocsFeedback.Vote>
		<DocsFeedback.Note>
			<DocsFeedback.NoteField>Anything we could add? (optional)</DocsFeedback.NoteField>
			<DocsFeedback.Send>Send feedback</DocsFeedback.Send>
		</DocsFeedback.Note>
	</DocsFeedback.Form>
</DocsFeedback>`;

namespace Preview {
	export interface Props {
		state?: DocsFeedback.State;
	}
}

/** The block in one state, with every part written. */
function Preview(handle: Handle<Preview.Props>) {
	return () => (
		<DocsFeedback state={handle.props.state}>
			<DocsFeedback.Thanks>Thanks for the feedback.</DocsFeedback.Thanks>
			<DocsFeedback.Form action="#feedback" page="/docs/alerts">
				<DocsFeedback.Vote>
					<DocsFeedback.Question>Was this page helpful?</DocsFeedback.Question>
					<DocsFeedback.Choices>
						<DocsFeedback.Choice value="yes">Yes</DocsFeedback.Choice>
						<DocsFeedback.Choice value="no">No</DocsFeedback.Choice>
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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), vstack({ gap: 8, align: "stretch" })]}>
			<Preview />
			<Preview state="sent" />
		</div>
	),
};
