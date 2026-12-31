/**
 * Stories of the section choosing the app's theme and the face posts are read in, and of it
 * saying the choice was kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import AppearanceSection from "~/resources/views/settings/appearance";

export default {
	followsTheSystem: () => (
		<AppearanceSection
			intl={STORY_INTL}
			current={{ theme: "system", face: "sans" }}
			saved={false}
		/>
	),
	saved: () => (
		<AppearanceSection intl={STORY_INTL} current={{ theme: "dark", face: "serif" }} saved />
	),
} satisfies Stories;
