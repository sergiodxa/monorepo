/**
 * One titled part of a reference page, with and without the line that leads into it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ReferenceSection from "~/resources/components/reference-section";

export default {
	withLead: () => (
		<ReferenceSection id="props" title="Props" lead="Every native attribute of a span, plus these.">
			<p>The table goes here.</p>
		</ReferenceSection>
	),
	titleAlone: () => (
		<ReferenceSection id="usage" title="Usage">
			<p>The example goes here.</p>
		</ReferenceSection>
	),
} satisfies Stories;
