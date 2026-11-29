/**
 * Live example for a `PageHeader` with tabs: each view of a monitor is a link with
 * `aria-current` on the one shown, and the incidents tab carries its count.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Badge, Button } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";

/** The source the page shows, matching the markup below. */
const CODE = `<PageHeader>
	<PageHeader.Crumbs aria-label="Breadcrumb">
		<PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
		<PageHeader.Crumb current>checkout-api</PageHeader.Crumb>
	</PageHeader.Crumbs>
	<PageHeader.Parent href="/monitors">Monitors</PageHeader.Parent>
	<PageHeader.Title>checkout-api</PageHeader.Title>
	<PageHeader.Status><Badge color="success" variant="secondary">Up</Badge></PageHeader.Status>
	<PageHeader.Actions><Button>Edit monitor</Button></PageHeader.Actions>
	<PageHeader.Tabs aria-label="Monitor views">
		<PageHeader.Tab href="/monitors/42" current>Overview</PageHeader.Tab>
		<PageHeader.Tab href="/monitors/42/incidents" count={3}>Incidents</PageHeader.Tab>
		<PageHeader.Tab href="/monitors/42/checks">Check log</PageHeader.Tab>
		<PageHeader.Tab href="/monitors/42/settings">Settings</PageHeader.Tab>
	</PageHeader.Tabs>
</PageHeader>`;

/** What the preview registry reads: the title, the source to show, and the header to draw. */
export default {
	title: "With tabs and counts",
	code: CODE,
	render: () => (
		<PageHeader>
			<PageHeader.Crumbs aria-label="Breadcrumb">
				<PageHeader.Crumb href="#monitors">Monitors</PageHeader.Crumb>
				<PageHeader.Crumb current>checkout-api</PageHeader.Crumb>
			</PageHeader.Crumbs>
			<PageHeader.Parent href="#monitors">Monitors</PageHeader.Parent>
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
				<PageHeader.Tab href="#overview" current>
					Overview
				</PageHeader.Tab>
				<PageHeader.Tab href="#incidents" count={3}>
					Incidents
				</PageHeader.Tab>
				<PageHeader.Tab href="#checks">Check log</PageHeader.Tab>
				<PageHeader.Tab href="#settings">Settings</PageHeader.Tab>
			</PageHeader.Tabs>
		</PageHeader>
	),
};
