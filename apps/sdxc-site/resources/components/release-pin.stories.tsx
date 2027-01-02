/**
 * The pill on the landing that names the latest release and links to its notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ReleasePin, { ReleasePinFallback } from "~/resources/components/release-pin";

export default {
	fallback: () => <ReleasePinFallback />,
	usual: () => (
		<ReleasePin
			release={{
				version: "2026.12.30",
				publishedAt: "2026-12-30T09:00:00Z",
				href: "https://github.com/sergiodxa/monorepo/releases/tag/2026.12.30",
				notes: "",
			}}
		/>
	),
} satisfies Stories;
