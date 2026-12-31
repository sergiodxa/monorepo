/**
 * A row of figures with a line under each: ruled, spaced, and centered at display size. A narrow
 * column pairs them, and an odd last one takes the whole row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StatStrip } from "./stat-strip.js";

/** Four short figures. */
const PROOF = [
	["4.2M", "Checks run every day"],
	["6", "Probe regions"],
	["38s", "Median alert latency"],
	["99.99%", "Measured uptime"],
] as const;

/** Three figures of uneven length. */
const TOTALS = [
	["12,400", "Status pages published"],
	["3,180", "Incidents resolved last month"],
	["2m 40s", "Median time to acknowledge"],
] as const;

export default {
	ruled: () => (
		<StatStrip>
			{PROOF.map(([figure, label]) => (
				<StatStrip.Item key={label}>
					<StatStrip.Figure>{figure}</StatStrip.Figure>
					<StatStrip.Label>{label}</StatStrip.Label>
				</StatStrip.Item>
			))}
		</StatStrip>
	),
	spaced: () => (
		<StatStrip variant="gap">
			{TOTALS.map(([figure, label]) => (
				<StatStrip.Item key={label}>
					<StatStrip.Figure>{figure}</StatStrip.Figure>
					<StatStrip.Label>{label}</StatStrip.Label>
				</StatStrip.Item>
			))}
		</StatStrip>
	),
	displayCentered: () => (
		<StatStrip size="display" align="center">
			{TOTALS.map(([figure, label]) => (
				<StatStrip.Item key={label}>
					<StatStrip.Figure>{figure}</StatStrip.Figure>
					<StatStrip.Label>{label}</StatStrip.Label>
				</StatStrip.Item>
			))}
		</StatStrip>
	),
} satisfies Stories;
