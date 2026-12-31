/**
 * Stories of the shell every signed-in page is drawn in: its sidebar wide and narrow, its palette
 * open, a message after a change, and what a support visit is shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Text } from "@sdxc/ui";

import { STORY_SIDEBAR, StoryApp } from "~/app/test/stories";
import { FEED_PALETTE_ID } from "~/resources/layouts/app";

export const frames = STORY_SIDEBAR;

export default {
	shell: () => (
		<StoryApp heading="Reading" description="Everything you follow, newest first.">
			<Text>The page goes here.</Text>
		</StoryApp>
	),
	collapsed: () => (
		<StoryApp heading="Reading" collapsed>
			<Text>The page goes here.</Text>
		</StoryApp>
	),
	palette: () => (
		<StoryApp heading="Reading" open={{ id: FEED_PALETTE_ID, command: "show-modal" }}>
			<Text>The page goes here.</Text>
		</StoryApp>
	),
	toasts: () => (
		<StoryApp
			heading="Reading"
			toasts={[
				{ id: "unfollowed", title: "You no longer follow Harbor Daily" },
				{
					id: "refused",
					title: "That address did not answer",
					description: "Try again in a few minutes.",
				},
			]}
		>
			<Text>The page goes here.</Text>
		</StoryApp>
	),
	supportVisit: () => (
		<StoryApp heading="Reading" offered={{ posts: false, feeds: true, account: false }}>
			<Text>The page goes here.</Text>
		</StoryApp>
	),
} satisfies Stories;
