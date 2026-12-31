/**
 * The date and time a chapter goes out at, in the author's own zone: empty and set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Label } from "@sdxc/ui";

import { CMSPane } from "~/app/test/stories-cms";
import { LocalTimeField } from "~/resources/components/stories/local-time-field";

/** The field under its label. */
function field(value: string | null) {
	return (
		<CMSPane>
			<Label htmlFor="at">Publish at</Label>
			<LocalTimeField id="at" value={value} />
		</CMSPane>
	);
}

export default {
	empty: () => field(null),
	set: () => field("2026-12-18T15:30:00.000Z"),
} satisfies Stories;
