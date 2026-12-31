/**
 * A story for the diagram that walks through one run of a flow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import FlowDiagram from "~/resources/components/marketing/flow-diagram";

export default {
	Run: () => (
		<PublicPart>
			{" "}
			<FlowDiagram
				labels={{
					name: STORY_T("landing.flows.diagram.name"),
					pause: STORY_T("landing.flows.diagram.pause"),
					schedule: STORY_T("landing.flows.diagram.schedule"),
					scheduleDetail: STORY_T("landing.flows.diagram.scheduleDetail", {
						minutes: 15,
					}),
					steps: [
						STORY_T("landing.flows.diagram.signIn"),
						STORY_T("landing.flows.diagram.token"),
						STORY_T("landing.flows.diagram.call"),
						STORY_T("landing.flows.diagram.check"),
					],
					passed: STORY_T("landing.flows.diagram.passed"),
					alert: STORY_T("landing.flows.diagram.alert"),
				}}
			/>
		</PublicPart>
	),
} satisfies Stories;
