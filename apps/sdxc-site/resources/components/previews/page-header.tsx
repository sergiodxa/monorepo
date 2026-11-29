/**
 * Live preview for `PageHeader`: one monitor's screen opening with its trail, its name and
 * status, a one-line description and the actions with the primary one last. In a narrow frame
 * the trail gives way to a link back to the monitors list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EllipsisIcon } from "@sdxc/icons";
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
	<PageHeader.Status><Badge color="danger" variant="secondary">Down</Badge></PageHeader.Status>
	<PageHeader.Actions>
		<Button variant="outline" color="neutral">Pause</Button>
		<Button>Edit monitor</Button>
		<Button variant="ghost" color="neutral" aria-label="More actions">…</Button>
	</PageHeader.Actions>
	<PageHeader.Description>
		HTTPS check of api.acme.dev/health every 30 seconds from 6 regions.
	</PageHeader.Description>
</PageHeader>`;

/** What the preview registry reads: the source to show, and the header to draw. */
export default {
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
};
