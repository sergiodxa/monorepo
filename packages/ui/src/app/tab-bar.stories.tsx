/**
 * A phone's destinations under the thumb, named and with icons alone, each with a count on one of
 * them. The bar stays at every width here, where an app hides it once its sidebar fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { BellIcon, HouseIcon, InboxIcon, MailIcon, SearchIcon } from "@sdxc/icons";

import { StoryPage } from "../test/story-page.js";

import { TabBar } from "./tab-bar.js";

/** The messages the screen above the bar lists. */
const MESSAGES = ["Weekly digest", "Your order shipped", "Reading list: 3 new"];

/** The screen the bar moves away from. */
function Messages(_handle: Handle) {
	return () => (
		<div mix={css({ display: "grid", gap: "0.5rem", padding: "1rem" })}>
			<strong>Inbox</strong>
			{MESSAGES.map((subject) => (
				<span
					key={subject}
					mix={css({
						paddingBlock: "0.5rem",
						borderBlockEnd: "1px solid var(--ui-neutral-border)",
						fontSize: "0.875rem",
					})}
				>
					{subject}
				</span>
			))}
		</div>
	);
}

export default {
	labels: () => (
		<StoryPage>
			<Messages />
			<TabBar label="Primary" hideFrom="never">
				<TabBar.Item href="/">
					<TabBar.ItemIcon>
						<HouseIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Home</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/search">
					<TabBar.ItemIcon>
						<SearchIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Search</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/inbox" current>
					<TabBar.ItemIcon>
						<InboxIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Inbox</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/alerts" count={3} countLabel="3 new">
					<TabBar.ItemIcon>
						<BellIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Alerts</TabBar.ItemLabel>
				</TabBar.Item>
			</TabBar>
		</StoryPage>
	),
	iconsOnly: () => (
		<StoryPage>
			<Messages />
			<TabBar label="Primary" hideFrom="never" showLabels={false}>
				<TabBar.Item href="/" current>
					<TabBar.ItemIcon>
						<HouseIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Home</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/explore">
					<TabBar.ItemIcon>
						<SearchIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Explore</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/notifications" count={120} countLabel="120 unread">
					<TabBar.ItemIcon>
						<BellIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Notifications</TabBar.ItemLabel>
				</TabBar.Item>
				<TabBar.Item href="/messages">
					<TabBar.ItemIcon>
						<MailIcon />
					</TabBar.ItemIcon>
					<TabBar.ItemLabel>Messages</TabBar.ItemLabel>
				</TabBar.Item>
			</TabBar>
		</StoryPage>
	),
} satisfies Stories;
