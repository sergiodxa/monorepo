/**
 * The announcement chip as a link in its quiet look, then in each other look it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack, flexWrap } from "@sdxc/u/layout";

import { AnnouncementChip } from "./announcement-chip.js";

export default {
	looks: () => (
		<div mix={vstack({ gap: 5, align: "start" })}>
			<AnnouncementChip href="/changelog/custom-domains">
				Status pages now support custom domains
			</AnnouncementChip>
			<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
				<AnnouncementChip variant="soft">Scheduled maintenance windows</AnnouncementChip>
				<AnnouncementChip variant="pill">New: heartbeat monitors</AnnouncementChip>
				<AnnouncementChip variant="mono">Changelog</AnnouncementChip>
				<AnnouncementChip variant="special" href="/changelog/multi-region">
					Launching multi-region checks
				</AnnouncementChip>
			</div>
		</div>
	),
} satisfies Stories;
