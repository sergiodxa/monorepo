/**
 * Stories for the marketing site's header and footer: for a visitor, a teammate and a developer,
 * and with each menu open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { MarketingPage, STORY_CHROME } from "~/app/test/stories-public";
import MarketingLayout from "~/resources/layouts/marketing";

/** A page's content, tall enough for a menu to open over. */
const CONTENT = <div style={{ minBlockSize: "40rem" }} />;

export default {
	Visitor: () => <MarketingPage>{CONTENT}</MarketingPage>,
	"Signed in": () => <MarketingPage signedIn>{CONTENT}</MarketingPage>,
	"Development sign-in": () => (
		<StoryPage>
			<MarketingLayout
				isSignedIn={false}
				{...STORY_CHROME}
				devLogin={{ href: "/dev-login", label: "Dev login" }}
			>
				{CONTENT}
			</MarketingLayout>
		</StoryPage>
	),
	"Features menu": () => (
		<StoryPage>
			<div data-story-press="#site-header nav button">
				<MarketingLayout isSignedIn={false} {...STORY_CHROME}>
					{CONTENT}
				</MarketingLayout>
			</div>
		</StoryPage>
	),
	"Phone menu": () => (
		<StoryPage>
			<div data-story-press='[aria-label="Open menu"]'>
				<MarketingLayout isSignedIn={false} {...STORY_CHROME}>
					{CONTENT}
				</MarketingLayout>
			</div>
		</StoryPage>
	),
} satisfies Stories;
