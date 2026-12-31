/**
 * A story for the local development login, which names the person its button signs in as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import DevLoginView from "~/resources/views/auth/dev-login";
export default {
	"Sign in": () => (
		<StoryPage>
			<DevLoginView
				title={STORY_T("page.devLogin.title")}
				description={STORY_T("page.devLogin.description", { email: "ada@example.com" })}
				cta={STORY_T("page.devLogin.cta", { name: "Ada Example" })}
			/>
		</StoryPage>
	),
} satisfies Stories;
