/**
 * The question under every help page: whether it answered the reader, with room to say what
 * was missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { DocsFeedback } from "@sdxc/ui/docs";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import routes from "~/routes/web";

export namespace HelpFeedback {
	export interface Props {
		t: LandingTranslate;
		/** The page being voted on. */
		path: string;
		/** Whether this reader's vote was just taken. */
		sent: boolean;
	}
}

/** Renders the vote, or the thanks in its place once one was sent. */
export default function HelpFeedback(handle: Handle<HelpFeedback.Props>) {
	return () => {
		let { path, sent, t } = handle.props;

		return (
			<DocsFeedback id="docs-feedback" state={sent ? "sent" : "idle"}>
				<DocsFeedback.Thanks>{t("docs.feedback.thanks")}</DocsFeedback.Thanks>
				<DocsFeedback.Form action={routes.docs.feedback.href()} page={path} resetScroll="manual">
					<DocsFeedback.Vote>
						<DocsFeedback.Question>{t("docs.feedback.question")}</DocsFeedback.Question>
						<DocsFeedback.Choices>
							<DocsFeedback.Choice value="yes">{t("docs.feedback.yes")}</DocsFeedback.Choice>
							<DocsFeedback.Choice value="no">{t("docs.feedback.no")}</DocsFeedback.Choice>
						</DocsFeedback.Choices>
					</DocsFeedback.Vote>
					<DocsFeedback.Note>
						<DocsFeedback.NoteField>{t("docs.feedback.note")}</DocsFeedback.NoteField>
						<DocsFeedback.Send>{t("docs.feedback.send")}</DocsFeedback.Send>
					</DocsFeedback.Note>
				</DocsFeedback.Form>
			</DocsFeedback>
		);
	};
}
