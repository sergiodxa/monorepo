/**
 * Stories of the sign-in a developer's own machine offers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, StoryPage } from "~/app/test/stories";
import DevLogin from "~/resources/views/auth/dev-login";

export default {
	signIn: () => (
		<StoryPage>
			<DevLogin
				intl={STORY_INTL}
				person={{ name: "Ada Lovelace", email: "ada@reader.example.com" }}
			/>
		</StoryPage>
	),
} satisfies Stories;
