/**
 * Stories of the mark a link out of the app carries: after a word, after a long line and in the
 * color of what it follows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { mis } from "@sdxc/u/size";
import { Text } from "@sdxc/ui";

import OutboundMark from "~/resources/views/outbound-mark";

export default {
	afterWords: () => (
		<Text>
			Harbor Daily
			<OutboundMark mix={mis(1)} />
		</Text>
	),
	afterALongLine: () => (
		<Text>
			Everything the lighthouse keepers wrote down about the tides between 1911 and 1938
			<OutboundMark mix={mis(1)} />
		</Text>
	),
	inTheLinksColor: () => (
		<Text mix={fg("brand")}>
			Visit the site
			<OutboundMark mix={mis(1)} />
		</Text>
	),
} satisfies Stories;
