/**
 * Stories of the email a message to support arrives as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import support from "~/app/emails/support";
import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";

const Support = support.body;

export default {
	signedIn: () => (
		<Support
			locale={STORY_LOCALE}
			t={STORY_INTL.t}
			name="Ada Lovelace"
			email="ada@reader.example.com"
			topic="problem"
			page="feed-not-updating"
			message={
				"Harbor Daily stopped updating three days ago.\n\nIts page says the site answered with an error."
			}
			signedIn
		/>
	),
	unnamed: () => (
		<Support
			locale={STORY_LOCALE}
			t={STORY_INTL.t}
			name=""
			email="a-very-long-mailbox-name-nobody-would-type-twice@subscriptions.reader.example.com"
			topic="question"
			page=""
			message={"https://harbordaily.example.com/" + "a-long-address-without-a-break-".repeat(4)}
			signedIn={false}
		/>
	),
} satisfies Stories;
