/**
 * Stories for the pages an unsubscribe link opens: the question before anything is deleted, the
 * receipt after it, and the answer to a link that no longer verifies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button, LinkButton } from "@sdxc/ui";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import UnsubscribeView from "~/resources/views/unsubscribe";
export default {
	Confirm: () => (
		<StoryPage>
			<UnsubscribeView
				title={STORY_T("page.unsubscribe.confirm.title")}
				body={STORY_T("page.unsubscribe.confirm.body")}
			>
				<Button type="button" color="danger">
					{STORY_T("page.unsubscribe.confirm.cta")}
				</Button>
			</UnsubscribeView>
		</StoryPage>
	),
	Done: () => (
		<StoryPage>
			<UnsubscribeView
				title={STORY_T("page.unsubscribe.done.title")}
				body={STORY_T("page.unsubscribe.done.body")}
			>
				<LinkButton href="/" color="neutral" variant="outline">
					{STORY_T("page.unsubscribe.done.cta")}
				</LinkButton>
			</UnsubscribeView>
		</StoryPage>
	),
	"Invalid link": () => (
		<StoryPage>
			<UnsubscribeView
				title={STORY_T("page.digestUnsubscribe.invalid.title")}
				body={STORY_T("page.digestUnsubscribe.invalid.body")}
			>
				<LinkButton href="/" color="neutral" variant="outline">
					{STORY_T("page.digestUnsubscribe.invalid.cta")}
				</LinkButton>
			</UnsubscribeView>
		</StoryPage>
	),
} satisfies Stories;
