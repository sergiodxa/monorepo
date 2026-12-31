/**
 * One figure: alone, with the link that adds one more, and with a long value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import StatCard from "~/resources/components/stat-card";

export default {
	usual: () => <StatCard label="HTTP Monitors" value="24" />,
	withCreate: () => (
		<StatCard label="HTTP Monitors" value="24" create={{ href: "#", label: "Create Monitor" }} />
	),
	namesItsMonitor: () => (
		<StatCard
			label={
				<>
					Slowest Endpoint <em>Nightly export of every customer invoice</em>
				</>
			}
			value="12,480 ms"
		/>
	),
} satisfies Stories;
