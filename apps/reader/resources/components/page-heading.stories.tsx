/**
 * Stories of the header every signed-in page opens with, in a pane as wide as the window: a
 * name alone, and everything a header can carry at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import PageHeading from "~/resources/components/page-heading";
import { FeedFailure } from "~/resources/views/reading/feed";

/** Where a feed's name leads. */
const SITE = { href: "https://harbordaily.example.com/", label: "Visit the site" };

/** Views of one page, the first of them open. */
const TABS = [
	{ href: "?show=all", label: "All", count: 137, current: true },
	{ href: "?show=unread", label: "Unread", count: 9 },
	{ href: "?show=read", label: "Read" },
];

export default {
	name: () => <PageHeading heading="Saved" />,
	linked: () => (
		<PageHeading heading="Harbor Daily" headingLink={SITE} description="Checked 12 minutes ago" />
	),
	everything: () => (
		<PageHeading
			parent={{ href: "/settings", label: "Settings" }}
			heading="Harbor Daily"
			headingLink={SITE}
			description="Checked 2 hours ago"
			status={<FeedFailure label="The last 6 checks failed" />}
			actions={
				<Button color="neutral" variant="ghost" size="sm">
					Check feed
				</Button>
			}
			primaryAction={<Button size="sm">Follow</Button>}
			tabs={TABS}
			tabsLabel="Which posts to show"
		/>
	),
	longName: () => (
		<PageHeading
			heading="The Atlas of Small Coastal Weather Stations and Tide Tables"
			headingLink={SITE}
			description="Checked 2 hours ago"
			status={
				<FeedFailure label="Las últimas 6 revisiones fallaron: no se pudo contactar con el sitio" />
			}
		/>
	),
} satisfies Stories;
