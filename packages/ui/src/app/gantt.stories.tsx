/**
 * A roadmap of two quarters: one project on its way, one late with its hatched tail, one planned
 * and one without dates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { raw } from "@sdxc/u/general";

import { Gantt } from "./gantt.js";

/** The chart's strings. */
const LABELS: Gantt.Labels = {
	today: "Today",
	schedule: "{start} to {end}",
	progress: "{percent} complete",
	projected: "projected to finish {date}",
	unscheduled: "No dates yet",
};

export default {
	roadmap: () => (
		<div
			mix={[
				raw({
					display: "flex",
					inlineSize: "100%",
					blockSize: "20.25rem",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "var(--ui-radius-lg)",
					overflow: "hidden",
					"--ui-gantt-list-width": "11rem",
				}),
			]}
		>
			<Gantt
				label="Roadmap"
				start="2026-09-01"
				end="2027-02-28"
				today="2026-11-12"
				labels={LABELS}
				mix={[raw({ flex: "1 1 auto" })]}
			>
				<Gantt.Group>
					<Gantt.GroupHeader>
						<Gantt.GroupTitle>Q4 2026</Gantt.GroupTitle>
					</Gantt.GroupHeader>
					<Gantt.GroupItems>
						<Gantt.Item start="2026-09-14" end="2026-12-11" progress={0.7}>
							<Gantt.ItemLabel>
								<Gantt.ItemName>Checkout v2</Gantt.ItemName>
							</Gantt.ItemLabel>
							<Gantt.ItemBar>Checkout v2</Gantt.ItemBar>
						</Gantt.Item>
						<Gantt.Item
							start="2026-09-07"
							end="2026-11-06"
							projectedEnd="2026-11-25"
							progress={0.85}
						>
							<Gantt.ItemLabel>
								<Gantt.ItemName>Search revamp</Gantt.ItemName>
							</Gantt.ItemLabel>
							<Gantt.ItemBar>Search revamp</Gantt.ItemBar>
						</Gantt.Item>
					</Gantt.GroupItems>
				</Gantt.Group>
				<Gantt.Group>
					<Gantt.GroupHeader>
						<Gantt.GroupTitle>Q1 2027</Gantt.GroupTitle>
					</Gantt.GroupHeader>
					<Gantt.GroupItems>
						<Gantt.Item start="2026-12-07" end="2027-02-19">
							<Gantt.ItemLabel>
								<Gantt.ItemName>Design tokens</Gantt.ItemName>
							</Gantt.ItemLabel>
							<Gantt.ItemBar>Design tokens</Gantt.ItemBar>
						</Gantt.Item>
						<Gantt.Item>
							<Gantt.ItemLabel>
								<Gantt.ItemName>Edge cache</Gantt.ItemName>
							</Gantt.ItemLabel>
							<Gantt.ItemBar>No dates yet</Gantt.ItemBar>
						</Gantt.Item>
					</Gantt.GroupItems>
				</Gantt.Group>
			</Gantt>
		</div>
	),
} satisfies Stories;
