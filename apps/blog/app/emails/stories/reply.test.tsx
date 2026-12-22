/**
 * Renders the reply email: the subject names who replied and where, the body carries the reply
 * under the reader's own words, and the stop link is in the footer and in the headers mailbox
 * providers draw their unsubscribe button from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import emails from "~/app/emails";
import { mail } from "~/app/initializers/mail";

/** A reply as the job builds it. */
const PROPS = {
	storyTitle: "Dracaena Malfoy and The Boy Who Lived",
	place: "Chapter 88: The Final Match",
	replier: "Sergio",
	body: "I will keep posting there.\n\nHere first, though.",
	yours: "Will you still post on Wattpad?",
	url: "https://sergiodxa.com/stories/dracaena/88-the-final-match/comments?comment=2#comment-2",
	stopUrl: "https://sergiodxa.com/stories/reply-emails/token",
};

describe("the reply email", () => {
	test("names who replied, and carries both comments, the link and the way out", async () => {
		let rendered = unwrap(await mail.render(emails.stories.reply, { props: PROPS }));

		expect(rendered.subject).toBe("Sergio replied to your comment on Chapter 88: The Final Match");
		expect(rendered.text).toContain(PROPS.yours);
		expect(rendered.text).toContain("Here first, though.");
		expect(rendered.text).toContain(PROPS.url);
		expect(rendered.text).toContain(PROPS.stopUrl);
	});
});
