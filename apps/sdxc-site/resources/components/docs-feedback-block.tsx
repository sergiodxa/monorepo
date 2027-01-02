/**
 * The "Was this helpful?" block closing a docs page, wired to the site's feedback endpoint.
 * The endpoint redirects back with `?feedback=sent`. A Worker render passes that on as `sent`;
 * a stored page is idle and the browser mixin reveals the thank-you. A link to the
 * contact form follows it, so a reader the page did not help can ask a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { DocsFeedback } from "@sdxc/ui/docs";
import { clientEntry } from "remix/component";

import { docsFeedbackSent } from "~/resources/components/docs-feedback-sent";
import routes from "~/routes/web";

/** The block's element id, which the endpoint's redirect names as its fragment. */
export const DOCS_FEEDBACK_ID = "feedback";

/** The query parameter the endpoint's redirect sets once a vote is recorded. */
export const FEEDBACK_SENT_PARAM = "feedback";

/** The value {@link FEEDBACK_SENT_PARAM} carries after a recorded vote. */
export const FEEDBACK_SENT_VALUE = "sent";

/**
 * Whether `url` is the page the endpoint just sent a reader back to, so the block shows its
 * thank-you in place of the form.
 *
 * @example isFeedbackSent(ctx.url)
 */
export function isFeedbackSent(url: URL): boolean {
	return url.searchParams.get(FEEDBACK_SENT_PARAM) === FEEDBACK_SENT_VALUE;
}

/**
 * The contact form's address carrying `path` as the page the reader came from.
 *
 * @example contactHref("/docs/sdxc/deploy") // "/docs/contact?page=%2Fdocs%2Fsdxc%2Fdeploy"
 */
export function contactHref(path: string): string {
	return `${routes.docs.contact.index.href()}?${new URLSearchParams({ page: path })}`;
}

/** Props cross into the browser with the island, so they stay plain serializable data. */
type DocsFeedbackBlockProps = {
	/** The page the vote is about, as its path; the endpoint sends the reader back to it. */
	path: string;
	/** Whether the reader just voted on this page, from {@link isFeedbackSent}. */
	sent: boolean;
};

/**
 * Renders the vote form posting to `/docs/feedback`, or its thank-you once `sent`, then a
 * "Contact us" link naming this page, so the question the reader sends arrives with it.
 * The island hydrates on a stored page, where `?feedback=sent` is applied in the browser.
 *
 * @example <DocsFeedbackBlock path={activePath} sent={isFeedbackSent(ctx.url)} />
 */
export const DocsFeedbackBlock = clientEntry(
	import.meta.url,
	function DocsFeedbackBlock(handle: Handle<DocsFeedbackBlockProps>) {
		return () => (
			<div mix={[docsFeedbackSent()]}>
				<DocsFeedback id={DOCS_FEEDBACK_ID} state={handle.props.sent ? "sent" : "idle"}>
					<DocsFeedback.Thanks>Thanks for the feedback.</DocsFeedback.Thanks>
					<DocsFeedback.Form action={routes.docsFeedback.href()} page={handle.props.path}>
						<DocsFeedback.Vote>
							<DocsFeedback.Question>Was this page helpful?</DocsFeedback.Question>
							<DocsFeedback.Choices>
								<DocsFeedback.Choice value="yes">Yes</DocsFeedback.Choice>
								<DocsFeedback.Choice value="no">No</DocsFeedback.Choice>
							</DocsFeedback.Choices>
						</DocsFeedback.Vote>
						<DocsFeedback.Note>
							<DocsFeedback.NoteField>What could make it better? (optional)</DocsFeedback.NoteField>
							<DocsFeedback.Send>Send feedback</DocsFeedback.Send>
						</DocsFeedback.Note>
					</DocsFeedback.Form>
				</DocsFeedback>
				<p mix={[m("0.75rem", 0, 0, 0), text("sm"), fg("neutral.muted")]}>
					Still stuck?{" "}
					<a href={contactHref(handle.props.path)} mix={[fg("brand"), weight("medium")]}>
						Contact us
					</a>
				</p>
			</div>
		);
	},
);

export default DocsFeedbackBlock;
