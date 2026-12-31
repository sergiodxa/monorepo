/**
 * A help center's sidebar with its filter and a link under it, narrowed by a query, and with a
 * query no page answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { is, maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import type { DocsTree } from "./utils/docs-tree.js";

import { DocsNav } from "./docs-nav.js";

/** Three sections the way a monitoring product's help docs route a reader. */
const TREE: DocsTree = {
	label: "Documentation",
	sections: [
		{
			title: "Get started",
			items: [
				{ title: "Quickstart", href: "/docs/quickstart" },
				{ title: "Add your first monitor", href: "/docs/first-monitor" },
			],
		},
		{
			title: "Alerts",
			items: [
				{ title: "How alerts work", href: "/docs/alerts" },
				{
					title: "Channels",
					items: [
						{ title: "Email", href: "/docs/alerts/email" },
						{ title: "Slack", href: "/docs/alerts/slack" },
						{ title: "Webhooks", href: "/docs/alerts/webhooks", badge: "New" },
					],
				},
				{
					title: "On-call",
					items: [
						{ title: "Rotations", href: "/docs/on-call/rotations" },
						{ title: "Overrides", href: "/docs/on-call/overrides" },
					],
				},
				{ title: "Escalation policies", href: "/docs/escalation" },
			],
		},
		{
			title: "Fix a problem",
			items: [
				{ title: "I didn't get an alert", href: "/docs/no-alert" },
				{ title: "My check says down but the site is up", href: "/docs/false-down" },
			],
		},
	],
};

/** The sidebar at the width a docs page docks it, narrowed by `query`. */
function HelpNav(handle: Handle<{ query?: string }>) {
	return () => (
		<div mix={[is("full"), maxIs("16rem")]}>
			<DocsNav
				tree={TREE}
				activePath="/docs/alerts/webhooks"
				query={handle.props.query}
				collapseGroups
			>
				<DocsNav.Filter>
					<DocsNav.FilterLabel>Filter pages</DocsNav.FilterLabel>
					<DocsNav.FilterInput placeholder="Filter pages" />
					<DocsNav.FilterEmpty>No page matches</DocsNav.FilterEmpty>
				</DocsNav.Filter>
				<DocsNav.Footer>
					<a href="/support" mix={[text("sm"), fg("brand")]}>
						Contact support
					</a>
				</DocsNav.Footer>
			</DocsNav>
		</div>
	);
}

export default {
	currentPage: () => <HelpNav />,
	filtered: () => <HelpNav query="alert" />,
	noMatch: () => <HelpNav query="invoices" />,
	treeOnly: () => (
		<div mix={[is("full"), maxIs("16rem")]}>
			<DocsNav tree={TREE} activePath="/docs/quickstart" />
		</div>
	),
} satisfies Stories;
