/**
 * A story for the page that asks before signing a person out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import LogoutView from "~/resources/views/auth/logout";
export default {
	Confirm: () => (
		<StoryPage>
			<LogoutView title={STORY_T("page.logout.title")} cta={STORY_T("page.logout.cta")} />
		</StoryPage>
	),
} satisfies Stories;
