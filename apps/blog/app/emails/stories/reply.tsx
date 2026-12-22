/**
 * The email a commenter gets when someone replies to them: who replied and where, the reply
 * under their own words, and a link straight to it. Mailbox providers draw their unsubscribe
 * button from the same signed link the footer shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";

export default createEmail(emails.stories.reply, {
	subject: ({ replier, place }) => `${replier} replied to your comment on ${place}`,
	unsubscribe: ({ stopUrl }) => ({ url: stopUrl }),
	/** Named under the site's host, for mail filters and providers' feedback loops. */
	list: () => ({ id: "story-replies.sergiodxa.com", name: "Replies to your comments" }),
	body: (handle) => () => {
		let { storyTitle, place, replier, body, yours, url, stopUrl } = handle.props;
		return (
			<Email.Layout title={`New reply on ${storyTitle}`} preview={body}>
				<Email.Heading>
					{replier} replied to your comment on {place}
				</Email.Heading>
				<Email.Text>You wrote: “{yours}”</Email.Text>
				{body.split(/\n\s*\n/).map((paragraph) => (
					<Email.Text>{paragraph}</Email.Text>
				))}
				<Email.Button href={url}>See the reply</Email.Button>
				<Email.Footer>
					You commented on {storyTitle} at sergiodxa.com.{" "}
					<Email.Link href={stopUrl}>Stop emails about replies</Email.Link>
				</Email.Footer>
			</Email.Layout>
		);
	},
	preview: () => ({
		storyTitle: "Dracaena Malfoy and The Boy Who Lived",
		place: "Chapter 7: The Match",
		replier: "Luna",
		body: "Mine too. Wait until the next match!",
		yours: "Dracaena shouting at everyone is my favourite thing.",
		url: "https://sergiodxa.com/stories/dracaena/7-the-match/comments?comment=2#comment-2",
		stopUrl: "https://sergiodxa.com/stories/reply-emails/preview",
	}),
});
