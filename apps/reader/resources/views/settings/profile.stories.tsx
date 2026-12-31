/**
 * Story of the section that leads to the account holding the reader's name and email.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import ProfileSection from "~/resources/views/settings/profile";

export default {
	profile: () => (
		<ProfileSection intl={STORY_INTL} accountHref="https://auth.example.com/account" />
	),
} satisfies Stories;
