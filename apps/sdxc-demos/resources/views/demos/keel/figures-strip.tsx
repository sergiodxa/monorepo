/**
 * The four numbers that size Keel's traffic, set between two chapters as a pause in the column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Rails, StatStrip } from "@sdxc/ui/landing";

/**
 * Four figures about what runs through Keel, set at display size in the ruled column.
 *
 * @returns The render function producing the strip.
 */
export function FiguresStrip() {
	return () => (
		<Rails ruled marks="corners" spacing="compact">
			<StatStrip size="display" variant="gap">
				<StatStrip.Item>
					<StatStrip.Figure>$2.4B</StatStrip.Figure>
					<StatStrip.Label>Billed through Keel last year</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>41B</StatStrip.Figure>
					<StatStrip.Label>Usage events metered each month</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>18</StatStrip.Figure>
					<StatStrip.Label>Median days from contract to first invoice</StatStrip.Label>
				</StatStrip.Item>
				<StatStrip.Item>
					<StatStrip.Figure>37%</StatStrip.Figure>
					<StatStrip.Label>Fewer failed payments after recovery</StatStrip.Label>
				</StatStrip.Item>
			</StatStrip>
		</Rails>
	);
}
