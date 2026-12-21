/**
 * Renders the new-comment email: the subject names who wrote and where, the body quotes the
 * paragraph and the comment, and the link opens the comment, or the queue when it is held.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

/** A reader's reply on a paragraph, as the new-comment job builds it. */
const PROPS = {
	storyTitle: "Dracaena Malfoy and The Boy Who Lived",
	place: "Chapter 7: The Match",
	commenter: "Luna",
	body: "She would never admit it.",
	quote: "Dracaena had no idea whom she was shouting at anymore.",
	reply: true,
	held: false,
	url: "https://sergiodxa.com/stories/dracaena/7-the-match/comments?comment=1#comment-1",
	queueUrl: "https://sergiodxa.com/cms/comments",
};

describe("the new-comment email", () => {
	test("names the reply and its chapter, quotes the paragraph and links to the comment", async () => {
		let rendered = unwrap(await mail.render(emails.stories.newComment, { props: PROPS }));

		expect(rendered.subject).toBe("Luna replied on Chapter 7: The Match");
		expect(rendered.text).toContain(PROPS.quote);
		expect(rendered.text).toContain(PROPS.body);
		expect(rendered.text).toContain(PROPS.url);
	});

	test("points a held comment at the moderation queue", async () => {
		let rendered = unwrap(
			await mail.render(emails.stories.newComment, { props: { ...PROPS, held: true } }),
		);

		expect(rendered.subject).toBe("[Held] Luna replied on Chapter 7: The Match");
		expect(rendered.text).toContain(PROPS.queueUrl);
		expect(rendered.text).not.toContain(PROPS.url);
	});
});
