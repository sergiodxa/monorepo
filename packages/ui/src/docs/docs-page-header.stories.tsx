/**
 * The top of a package's reference page and of a help guide, whose longer title and lead wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DocsPageHeader } from "./docs-page-header.js";
import { PageActions } from "./page-actions.js";
import { PlanNotice } from "./plan-notice.js";

/** The page's Markdown, as an address the copy button can read. */
const MARKDOWN = "data:text/markdown,%23%20%40sdxc%2Fresult";

export default {
	packageReference: () => (
		<DocsPageHeader>
			<DocsPageHeader.Crumbs aria-label="Breadcrumb">
				<DocsPageHeader.Crumb href="/docs">Docs</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb>Packages</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb current>@sdxc/result</DocsPageHeader.Crumb>
			</DocsPageHeader.Crumbs>
			<DocsPageHeader.Title mono>@sdxc/result</DocsPageHeader.Title>
			<DocsPageHeader.Description>
				Return failures as values, so every caller sees the error it has to handle.
			</DocsPageHeader.Description>
			<DocsPageHeader.Meta>
				<DocsPageHeader.Updated>
					Last updated <time dateTime="2026-10-12">Oct 12, 2026</time>
				</DocsPageHeader.Updated>
				<PageActions>
					<PageActions.Copy href={MARKDOWN} copied="Copied" failed="Could not copy the page">
						Copy page
					</PageActions.Copy>
					<PageActions.More aria-label="More ways to use this page" />
					<PageActions.Menu aria-label="More ways to use this page">
						<PageActions.Link href="/docs/result.md">
							<PageActions.LinkText>
								<PageActions.LinkTitle>View as Markdown</PageActions.LinkTitle>
							</PageActions.LinkText>
						</PageActions.Link>
					</PageActions.Menu>
				</PageActions>
			</DocsPageHeader.Meta>
		</DocsPageHeader>
	),
	guideWithPlan: () => (
		<DocsPageHeader>
			<DocsPageHeader.Crumbs aria-label="Breadcrumb">
				<DocsPageHeader.Crumb href="/docs">Docs</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb href="/docs/alerts">Alerts</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb current>
					Page the next person when nobody acknowledges an alert
				</DocsPageHeader.Crumb>
			</DocsPageHeader.Crumbs>
			<DocsPageHeader.Title>
				Page the next person when nobody acknowledges an alert
			</DocsPageHeader.Title>
			<DocsPageHeader.Description>
				An escalation policy names who hears about an incident first, how long they have to answer,
				and who is called after them.
			</DocsPageHeader.Description>
			<PlanNotice>
				Available on the <a href="/pricing">Team and Business plans</a>, for workspace admins.
			</PlanNotice>
		</DocsPageHeader>
	),
} satisfies Stories;
