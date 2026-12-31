/**
 * The same handler served by each runtime, open on the first tab and on the one with the longest
 * code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import RuntimeShowcase from "~/resources/components/runtime-showcase";

export default {
	workers: () => <RuntimeShowcase>{null}</RuntimeShowcase>,
	node: () => (
		<div data-story-press='[value="Node"]'>
			<RuntimeShowcase>{null}</RuntimeShowcase>
		</div>
	),
} satisfies Stories;
