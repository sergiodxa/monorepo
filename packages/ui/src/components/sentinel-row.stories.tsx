/**
 * The last row of a feed while the next page loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CircleAlertIcon, GitPullRequestIcon, MessageSquareIcon } from "@sdxc/icons";
import { gap, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { spin } from "../animations/index.js";

import { Item } from "./item.js";
import { SentinelRow } from "./sentinel-row.js";
import { Separator } from "./separator.js";
import { Spinner } from "./spinner.js";

/** The page of notifications already loaded. */
const LOADED = [
	{
		id: "pr-412",
		icon: GitPullRequestIcon,
		title: "Review requested on #412",
		description: "sergiodxa · Second-factor authentication backoff",
	},
	{
		id: "alert-88",
		icon: CircleAlertIcon,
		title: "Monitor degraded",
		description: "api.acme.dev answered in 4.2s for 5 minutes",
	},
	{
		id: "comment-19",
		icon: MessageSquareIcon,
		title: "New comment on #398",
		description: "“Can the backoff be per subject rather than per IP?”",
	},
];

export default {
	loadingMore: () => (
		<div
			role="feed"
			aria-busy="true"
			aria-label="Notifications"
			mix={[vstack({ gap: 1, align: "stretch" }), is("full"), maxIs("26rem")]}
		>
			{LOADED.map((entry) => (
				<Item key={entry.id}>
					<Item.Media>
						<entry.icon aria-hidden="true" />
					</Item.Media>
					<Item.Content>
						<Item.Title>{entry.title}</Item.Title>
						<Item.Description>{entry.description}</Item.Description>
					</Item.Content>
				</Item>
			))}
			<Separator />
			<SentinelRow mix={gap(2)}>
				<Spinner size="sm" mix={spin()} aria-label="Loading more notifications" />
				Loading more…
			</SentinelRow>
		</div>
	),
} satisfies Stories;
