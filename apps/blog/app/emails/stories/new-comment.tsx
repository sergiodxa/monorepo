/**
 * The email the author gets for each new comment on a story: who wrote it, where, the paragraph
 * it answers and the comment itself, with a link straight to the comment on its thread. A
 * comment held for review shows only to its writer, so its link opens the moderation queue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";

export default createEmail(emails.stories.newComment, {
	/** `[Held] <commenter> on <place>`, so the inbox sorts comments needing review apart. */
	subject: ({ commenter, place, reply, held }) => {
		let subject = `${commenter} ${reply ? "replied" : "commented"} on ${place}`;
		return held ? `[Held] ${subject}` : subject;
	},
	body: (handle) => () => {
		let { storyTitle, place, commenter, body, quote, reply, held, url, queueUrl } = handle.props;
		return (
			<Email.Layout title={`New comment on ${storyTitle}`} preview={body}>
				<Email.Heading>
					{commenter} {reply ? "replied" : "commented"} on {place}
				</Email.Heading>
				{held ? (
					<Email.Text>
						Moderation held this comment for review, so readers cannot see it yet.
					</Email.Text>
				) : null}
				{quote ? <Email.Text>On the paragraph: “{quote}”</Email.Text> : null}
				{body.split(/\n\s*\n/).map((paragraph) => (
					<Email.Text>{paragraph}</Email.Text>
				))}
				{held ? (
					<Email.Button href={queueUrl}>Review it in the CMS</Email.Button>
				) : (
					<Email.Button href={url}>Open the comment</Email.Button>
				)}
				<Email.Footer>A new comment on {storyTitle} at sergiodxa.com.</Email.Footer>
			</Email.Layout>
		);
	},
	preview: () => ({
		storyTitle: "Dracaena Malfoy and The Boy Who Lived",
		place: "Chapter 7: The Match",
		commenter: "Luna",
		body: "Dracaena shouting at everyone is my favourite thing.",
		quote: "Dracaena had no idea whom she was shouting at anymore.",
		reply: false,
		held: false,
		url: "https://sergiodxa.com/stories/dracaena/7-the-match/comments?block=p-abc&comment=1#comment-1",
		queueUrl: "https://sergiodxa.com/cms/comments",
	}),
});
