/**
 * The band every landing section is drawn in, by tone and by how much room it leaves above and
 * below its content.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Band from "~/resources/components/band";

/** Enough text to see where a band's column starts and ends. */
const TEXT = "A band holds one idea, set in the measure every section of the page shares.";

export default {
	tones: () => (
		<div>
			<Band>{TEXT}</Band>
			<Band tone="tinted">{TEXT}</Band>
			<Band tone="grid" align="center">
				{TEXT}
			</Band>
		</div>
	),
	spacing: () => (
		<div>
			<Band spacing="hero" tone="grid" ruled={false}>
				The opening band of a page.
			</Band>
			<Band spacing="none">A band whose content brings its own room.</Band>
		</div>
	),
} satisfies Stories;
