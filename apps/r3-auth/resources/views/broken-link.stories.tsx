/**
 * The page for a sign-in link that cannot be followed: from an app this server does not know, and
 * from a known one that asks to return somewhere it never registered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import BrokenLinkView from "~/resources/views/broken-link";

const { t } = STORY_CONTEXT.intl;

export default {
	unknownApp: () => (
		<StoryPage>
			<BrokenLinkView
				title={t("authorize.brokenLink.title")}
				description={t("authorize.brokenLink.client")}
			/>
		</StoryPage>
	),
	wrongReturnAddress: () => (
		<StoryPage>
			<BrokenLinkView
				app={{ name: "Reader", logoUrl: null }}
				title={t("authorize.brokenLink.title")}
				description={t("authorize.brokenLink.redirect", { client: "Reader" })}
			/>
		</StoryPage>
	),
} satisfies Stories;
