/**
 * Stories for the page a sign-in or an invite that could not finish ends on: the usual reason
 * and one naming the address the invite was for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { STORY_T } from "~/app/test/stories-public";
import RefusedView from "~/resources/views/auth/refused";
/** The page's way out, the same for every reason. */
const HOME_LABEL = STORY_T("errors.backHome");

export default {
	"Sign-in failed": () => (
		<StoryPage>
			<RefusedView
				title={STORY_T("auth.error.signInFailedTitle")}
				message="The sign-in request expired."
				homeLabel={HOME_LABEL}
			/>
		</StoryPage>
	),
	"Invite for another address": () => (
		<StoryPage>
			<RefusedView
				title={STORY_T("page.acceptInvite.errors.pageTitle")}
				message={STORY_T("page.acceptInvite.errors.wrongEmail", {
					email: "operations-and-reliability@accounting.example.com",
				})}
				homeLabel={HOME_LABEL}
			/>
		</StoryPage>
	),
} satisfies Stories;
