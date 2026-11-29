/**
 * Live example for `PropertyList` as tiles: a customer's headline figures two to a row,
 * each in its own bordered tile, falling back to one column in a narrow pane.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PropertyList } from "@sdxc/ui/property-list";

/** The source the page shows, matching the markup below. */
const CODE = `<PropertyList variant="tiles">
	<PropertyList.Item>
		<PropertyList.Label>Plan</PropertyList.Label>
		<PropertyList.Value>Team, yearly</PropertyList.Value>
	</PropertyList.Item>
	<PropertyList.Item>
		<PropertyList.Label>Monthly revenue</PropertyList.Label>
		<PropertyList.Value>$1,240</PropertyList.Value>
	</PropertyList.Item>
	<PropertyList.Item>
		<PropertyList.Label>Seats</PropertyList.Label>
		<PropertyList.Value>18 of 25</PropertyList.Value>
	</PropertyList.Item>
	<PropertyList.Item>
		<PropertyList.Label>Open tickets</PropertyList.Label>
		<PropertyList.Value>
			<PropertyList.Empty>None</PropertyList.Empty>
		</PropertyList.Value>
	</PropertyList.Item>
</PropertyList>`;

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "Tiles",
	code: CODE,
	render: () => (
		<PropertyList variant="tiles">
			<PropertyList.Item>
				<PropertyList.Label>Plan</PropertyList.Label>
				<PropertyList.Value>Team, yearly</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Monthly revenue</PropertyList.Label>
				<PropertyList.Value>$1,240</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Seats</PropertyList.Label>
				<PropertyList.Value>18 of 25</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Open tickets</PropertyList.Label>
				<PropertyList.Value>
					<PropertyList.Empty>None</PropertyList.Empty>
				</PropertyList.Value>
			</PropertyList.Item>
		</PropertyList>
	),
};
