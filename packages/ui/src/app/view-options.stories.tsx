/**
 * The Display menu of a list of monitors, behind its button: layout, grouping, order, density and
 * the properties shown, read from the page's address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LayoutGridIcon, LayoutListIcon, TableIcon } from "@sdxc/icons";

import { ViewOptions } from "./view-options.js";

/** How a list of monitors is laid out, grouped and ordered. */
function MonitorsView() {
	return () => (
		<ViewOptions id="monitors-view" url="/monitors?status=down&group=region">
			<ViewOptions.Trigger>Display</ViewOptions.Trigger>
			<ViewOptions.Popover aria-label="Display">
				<ViewOptions.Field>
					<ViewOptions.Label>Layout</ViewOptions.Label>
					<ViewOptions.Segmented name="layout" defaultValue="table">
						<ViewOptions.Option value="list" label="List">
							<LayoutListIcon size={16} />
						</ViewOptions.Option>
						<ViewOptions.Option value="table" label="Table">
							<TableIcon size={16} />
						</ViewOptions.Option>
						<ViewOptions.Option value="grid" label="Grid">
							<LayoutGridIcon size={16} />
						</ViewOptions.Option>
					</ViewOptions.Segmented>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Grouping</ViewOptions.Label>
					<ViewOptions.Select name="group" defaultValue="none">
						<ViewOptions.Option value="none">No grouping</ViewOptions.Option>
						<ViewOptions.Option value="status">Status</ViewOptions.Option>
						<ViewOptions.Option value="region">Region</ViewOptions.Option>
					</ViewOptions.Select>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Ordering</ViewOptions.Label>
					<ViewOptions.Select name="order" defaultValue="name">
						<ViewOptions.Option value="name">Name</ViewOptions.Option>
						<ViewOptions.Option value="-checked">Last checked</ViewOptions.Option>
					</ViewOptions.Select>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Density</ViewOptions.Label>
					<ViewOptions.Segmented name="density" defaultValue="compact">
						<ViewOptions.Option value="compact">Compact</ViewOptions.Option>
						<ViewOptions.Option value="comfortable">Comfortable</ViewOptions.Option>
					</ViewOptions.Segmented>
				</ViewOptions.Field>
				<ViewOptions.Field>
					<ViewOptions.Label>Properties</ViewOptions.Label>
					<ViewOptions.Chips name="props" defaultValue={["status", "uptime", "response"]}>
						<ViewOptions.Option value="status">Status</ViewOptions.Option>
						<ViewOptions.Option value="uptime">Uptime</ViewOptions.Option>
						<ViewOptions.Option value="response">Response time</ViewOptions.Option>
						<ViewOptions.Option value="region">Region</ViewOptions.Option>
						<ViewOptions.Option value="tags">Tags</ViewOptions.Option>
					</ViewOptions.Chips>
				</ViewOptions.Field>
				<ViewOptions.Actions>
					<ViewOptions.SetDefault action="?">Set as default</ViewOptions.SetDefault>
					<ViewOptions.Apply>Apply</ViewOptions.Apply>
				</ViewOptions.Actions>
			</ViewOptions.Popover>
		</ViewOptions>
	);
}

export default {
	pressDisplay: () => <MonitorsView />,
	open: () => (
		<div data-story-press="button">
			<MonitorsView />
		</div>
	),
} satisfies Stories;
