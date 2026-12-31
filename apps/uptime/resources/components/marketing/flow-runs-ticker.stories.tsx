/**
 * A story for the list of a flow's latest runs, one of them failed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import FlowRunsTicker from "~/resources/components/marketing/flow-runs-ticker";

export default {
	runs: () => (
		<PublicPart>
			<FlowRunsTicker t={STORY_T} />
		</PublicPart>
	),
} satisfies Stories;
