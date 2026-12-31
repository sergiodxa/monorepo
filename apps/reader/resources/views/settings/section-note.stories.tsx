/**
 * Stories of the line a settings section opens with after something happened in it, in each tone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import SectionNote from "~/resources/views/settings/section-note";

export default {
	done: () => <SectionNote note={{ message: "Quiet hours saved.", color: "success" }} />,
	warning: () => (
		<SectionNote note={{ message: "That device was already forgotten.", color: "warning" }} />
	),
	refused: () => (
		<SectionNote
			note={{
				message:
					"That file is larger than this app reads. Export fewer feeds at a time, or split the file, and try again.",
				color: "danger",
			}}
		/>
	),
} satisfies Stories;
