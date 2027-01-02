/**
 * The billing month, on its first step and on a later one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import DemoTheme from "~/resources/components/demo-theme";
import { KEEL_THEME } from "~/resources/views/demos/keel/theme";
import { WorkflowBand } from "~/resources/views/demos/keel/workflow-band";

export default {
	firstStep: () => (
		<StoryPage siteFooter={false}>
			<DemoTheme {...KEEL_THEME}>
				<WorkflowBand />
			</DemoTheme>
		</StoryPage>
	),
	laterStep: () => (
		<StoryPage siteFooter={false} press='input[value="invoice"]'>
			<DemoTheme {...KEEL_THEME}>
				<WorkflowBand />
			</DemoTheme>
		</StoryPage>
	),
} satisfies Stories;
