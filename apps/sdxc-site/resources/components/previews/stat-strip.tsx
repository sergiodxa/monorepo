/**
 * Live preview for `StatStrip`: four proof figures with ruled seams, then three on the
 * unruled `gap` seam. The strip reads its own width, so it shows two columns in a narrow
 * frame, with an odd last figure spanning both, and one row from the `lg` container.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { StatStrip } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<StatStrip>
	<StatStrip.Item>
		<StatStrip.Figure>4.2M</StatStrip.Figure>
		<StatStrip.Label>Checks run every day</StatStrip.Label>
	</StatStrip.Item>
	<StatStrip.Item>
		<StatStrip.Figure>6</StatStrip.Figure>
		<StatStrip.Label>Probe regions</StatStrip.Label>
	</StatStrip.Item>
	<StatStrip.Item>
		<StatStrip.Figure>38s</StatStrip.Figure>
		<StatStrip.Label>Median alert latency</StatStrip.Label>
	</StatStrip.Item>
	<StatStrip.Item>
		<StatStrip.Figure>99.99%</StatStrip.Figure>
		<StatStrip.Label>Measured uptime</StatStrip.Label>
	</StatStrip.Item>
</StatStrip>

<StatStrip variant="gap">
	<StatStrip.Item>
		<StatStrip.Figure>12,400</StatStrip.Figure>
		<StatStrip.Label>Status pages published</StatStrip.Label>
	</StatStrip.Item>
	<StatStrip.Item>
		<StatStrip.Figure>3,180</StatStrip.Figure>
		<StatStrip.Label>Incidents resolved last month</StatStrip.Label>
	</StatStrip.Item>
	<StatStrip.Item>
		<StatStrip.Figure>2m 40s</StatStrip.Figure>
		<StatStrip.Label>Median time to acknowledge</StatStrip.Label>
	</StatStrip.Item>
</StatStrip>`;

/** What the preview registry reads: the source to show, and the strips to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), vstack({ gap: 12, align: "stretch" })]}>
			<StatStrip>
				<StatStrip.Item>
					<StatStrip.Figure>4.2M</StatStrip.Figure>
					<StatStrip.Label>Checks run every day</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>6</StatStrip.Figure>
					<StatStrip.Label>Probe regions</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>38s</StatStrip.Figure>
					<StatStrip.Label>Median alert latency</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>99.99%</StatStrip.Figure>
					<StatStrip.Label>Measured uptime</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>
			<StatStrip variant="gap">
				<StatStrip.Item>
					<StatStrip.Figure>12,400</StatStrip.Figure>
					<StatStrip.Label>Status pages published</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>3,180</StatStrip.Figure>
					<StatStrip.Label>Incidents resolved last month</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>2m 40s</StatStrip.Figure>
					<StatStrip.Label>Median time to acknowledge</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>
		</div>
	),
};
