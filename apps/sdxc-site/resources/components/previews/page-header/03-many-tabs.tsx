/**
 * Live example for a `PageHeader` with a repository's eight tabs: on a wide pane every tab sits
 * in the row, and under 40rem of header width the row keeps the first two and the current one,
 * folding the rest, counts included, into a "More" menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Badge, Button } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";

/** The source the page shows, matching the markup below. */
const CODE = `<PageHeader>
	<PageHeader.Title>acme / delta</PageHeader.Title>
	<PageHeader.Status><Badge variant="secondary">Public</Badge></PageHeader.Status>
	<PageHeader.Actions><Button variant="outline">Watch</Button></PageHeader.Actions>
	<PageHeader.Tabs aria-label="Repository" narrow={2} more="More">
		<PageHeader.Tab href="/acme/delta">Code</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/issues" count={26}>Issues</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/pulls" count={71} current>Pull requests</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/discussions" count={4}>Discussions</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/actions">Actions</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/projects" count={2}>Projects</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/security">Security</PageHeader.Tab>
		<PageHeader.Tab href="/acme/delta/settings">Settings</PageHeader.Tab>
	</PageHeader.Tabs>
</PageHeader>`;

/** A tab's address in the preview, which returns the reader to this page. */
function tab(path: string): string {
	return `/examples/acme/delta${path}`;
}

/** What the preview registry reads: the title, the source to show, and the header to draw. */
export default {
	title: "Many tabs, folded on a narrow pane",
	code: CODE,
	viewports: true,
	render: () => (
		<PageHeader>
			<PageHeader.Title>acme / delta</PageHeader.Title>
			<PageHeader.Status>
				<Badge variant="secondary">Public</Badge>
			</PageHeader.Status>
			<PageHeader.Actions>
				<Button variant="outline">Watch</Button>
			</PageHeader.Actions>
			<PageHeader.Tabs aria-label="Repository" narrow={2} more="More">
				<PageHeader.Tab href={tab("")}>Code</PageHeader.Tab>
				<PageHeader.Tab href={tab("/issues")} count={26}>
					Issues
				</PageHeader.Tab>
				<PageHeader.Tab href={tab("/pulls")} count={71} current>
					Pull requests
				</PageHeader.Tab>
				<PageHeader.Tab href={tab("/discussions")} count={4}>
					Discussions
				</PageHeader.Tab>
				<PageHeader.Tab href={tab("/actions")}>Actions</PageHeader.Tab>
				<PageHeader.Tab href={tab("/projects")} count={2}>
					Projects
				</PageHeader.Tab>
				<PageHeader.Tab href={tab("/security")}>Security</PageHeader.Tab>
				<PageHeader.Tab href={tab("/settings")}>Settings</PageHeader.Tab>
			</PageHeader.Tabs>
		</PageHeader>
	),
};
