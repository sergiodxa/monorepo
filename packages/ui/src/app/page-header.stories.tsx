/**
 * The top of a screen: one record with its trail, status and actions, the same with tabs, more tabs
 * than a phone fits, and a sticky header that compacts once the page scrolls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { EllipsisIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { text } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { StoryPage } from "../test/story-page.js";

import { PageHeader } from "./page-header.js";

/** The incident's timeline entries, long enough to scroll the page. */
const UPDATES = [
	"14:02 checkout-api failed its check from Frankfurt and São Paulo.",
	"14:03 Paged the on-call engineer through the payments escalation policy.",
	"14:05 Error rate on /charge reached 38%; the status page shows a partial outage.",
	"14:11 Rolled back release 2026.11.1 of the checkout service.",
	"14:14 Checks pass from every region; watching for 15 minutes before resolving.",
	"14:29 Resolved. Root cause: a connection pool sized for the old database.",
];

export default {
	record: () => (
		<PageHeader>
			<PageHeader.Crumbs aria-label="Breadcrumb">
				<PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
				<PageHeader.Crumb current>checkout-api</PageHeader.Crumb>
			</PageHeader.Crumbs>
			<PageHeader.Parent href="/monitors">Monitors</PageHeader.Parent>
			<PageHeader.Title>checkout-api</PageHeader.Title>
			<PageHeader.Status>
				<Badge color="danger" variant="secondary">
					Down
				</Badge>
			</PageHeader.Status>
			<PageHeader.Actions>
				<Button variant="outline" color="neutral" size="sm">
					Pause
				</Button>
				<Button size="sm">Edit monitor</Button>
				<Button variant="ghost" color="neutral" size="sm" aria-label="More actions">
					<EllipsisIcon size={16} aria-hidden="true" />
				</Button>
			</PageHeader.Actions>
			<PageHeader.Description>
				HTTPS check of api.acme.dev/health every 30 seconds from 6 regions.
			</PageHeader.Description>
		</PageHeader>
	),
	tabs: () => (
		<PageHeader>
			<PageHeader.Crumbs aria-label="Breadcrumb">
				<PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
				<PageHeader.Crumb current>checkout-api</PageHeader.Crumb>
			</PageHeader.Crumbs>
			<PageHeader.Parent href="/monitors">Monitors</PageHeader.Parent>
			<PageHeader.Title>checkout-api</PageHeader.Title>
			<PageHeader.Status>
				<Badge color="success" variant="secondary">
					Up
				</Badge>
			</PageHeader.Status>
			<PageHeader.Actions>
				<Button size="sm">Edit monitor</Button>
			</PageHeader.Actions>
			<PageHeader.Tabs aria-label="Monitor views">
				<PageHeader.Tab href="/monitors/checkout-api" current>
					Overview
				</PageHeader.Tab>
				<PageHeader.Tab href="/monitors/checkout-api/incidents" count={3}>
					Incidents
				</PageHeader.Tab>
				<PageHeader.Tab href="/monitors/checkout-api/checks">Check log</PageHeader.Tab>
				<PageHeader.Tab href="/monitors/checkout-api/settings">Settings</PageHeader.Tab>
			</PageHeader.Tabs>
		</PageHeader>
	),
	manyTabs: () => (
		<PageHeader>
			<PageHeader.Title>acme / delta</PageHeader.Title>
			<PageHeader.Status>
				<Badge variant="secondary">Public</Badge>
			</PageHeader.Status>
			<PageHeader.Actions>
				<Button variant="outline" size="sm">
					Watch
				</Button>
			</PageHeader.Actions>
			<PageHeader.Tabs aria-label="Repository" narrow={2} more="More">
				<PageHeader.Tab href="/acme/delta">Code</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/issues" count={26}>
					Issues
				</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/pulls" count={71} current>
					Pull requests
				</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/discussions" count={4}>
					Discussions
				</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/actions">Actions</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/projects" count={2}>
					Projects
				</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/security">Security</PageHeader.Tab>
				<PageHeader.Tab href="/acme/delta/settings">Settings</PageHeader.Tab>
			</PageHeader.Tabs>
		</PageHeader>
	),
	sticky: () => (
		<StoryPage>
			<div mix={css({ padding: "1.5rem", "--ui-app-gutter": "1.5rem" })}>
				<PageHeader sticky>
					<PageHeader.Crumbs aria-label="Breadcrumb">
						<PageHeader.Crumb href="/incidents">Incidents</PageHeader.Crumb>
						<PageHeader.Crumb current>INC-218</PageHeader.Crumb>
					</PageHeader.Crumbs>
					<PageHeader.Parent href="/incidents">Incidents</PageHeader.Parent>
					<PageHeader.Title>Checkout API returning 502s</PageHeader.Title>
					<PageHeader.Status>
						<Badge color="warning" variant="secondary">
							Monitoring
						</Badge>
					</PageHeader.Status>
					<PageHeader.Actions>
						<Button size="sm">Resolve</Button>
					</PageHeader.Actions>
					<PageHeader.Description>Opened 14:02 by checkout-api · 27 minutes</PageHeader.Description>
				</PageHeader>
				{UPDATES.map((update) => (
					<p key={update} mix={[css({ marginBlock: "0 12rem" }), text("sm"), fg("neutral.muted")]}>
						{update}
					</p>
				))}
			</div>
		</StoryPage>
	),
} satisfies Stories;
