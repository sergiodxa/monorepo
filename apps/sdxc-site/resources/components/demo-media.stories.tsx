/**
 * The invented product screens and company names the landing demos of the component pages show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { IncidentCard, StatusBoard, Wordmark, WORDMARKS } from "~/resources/components/demo-media";

export default {
	statusBoard: () => <StatusBoard />,
	incidentCard: () => <IncidentCard />,
	wordmarks: () => (
		<div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem" }}>
			{WORDMARKS.map((mark) => (
				<div key={mark.name} style={{ inlineSize: "9rem" }}>
					<Wordmark {...mark} />
				</div>
			))}
		</div>
	),
} satisfies Stories;
