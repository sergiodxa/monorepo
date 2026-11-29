/**
 * Live preview for `ViewOptions`: the Display popover of a monitors list, with layout,
 * grouping, ordering, density and visible properties written to the URL, and Set as default.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LayoutGridIcon, LayoutListIcon, TableIcon } from "@sdxc/icons";
import { ViewOptions } from "@sdxc/ui/app/view-options";

/** The source the page shows, matching the markup below. */
const CODE = `<ViewOptions id="monitors-view" url={request.url}>
	<ViewOptions.Trigger>Display</ViewOptions.Trigger>
	<ViewOptions.Popover aria-label="Display">
		<ViewOptions.Field>
			<ViewOptions.Label>Layout</ViewOptions.Label>
			<ViewOptions.Segmented name="layout" defaultValue="table">
				<ViewOptions.Option value="list" label="List"><LayoutListIcon /></ViewOptions.Option>
				<ViewOptions.Option value="table" label="Table"><TableIcon /></ViewOptions.Option>
				<ViewOptions.Option value="grid" label="Grid"><LayoutGridIcon /></ViewOptions.Option>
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
			<ViewOptions.SetDefault action="/settings/views/monitors">Set as default</ViewOptions.SetDefault>
			<ViewOptions.Apply>Apply</ViewOptions.Apply>
		</ViewOptions.Actions>
	</ViewOptions.Popover>
</ViewOptions>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<ViewOptions id="preview-monitors-view" url="/examples/monitors?status=down&group=region">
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
					<ViewOptions.SetDefault action="/examples/settings/views/monitors">
						Set as default
					</ViewOptions.SetDefault>
					<ViewOptions.Apply>Apply</ViewOptions.Apply>
				</ViewOptions.Actions>
			</ViewOptions.Popover>
		</ViewOptions>
	),
};
