/**
 * The question at the end of a docs page: asked, with an answer chosen, and once it was sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import DocsFeedbackBlock from "~/resources/components/docs-feedback-block";

export default {
	asked: () => <DocsFeedbackBlock path="/docs/sdxc/deploy" sent={false} />,
	answered: () => (
		<div data-story-press='input[value="no"], button[value="no"]'>
			<DocsFeedbackBlock path="/docs/sdxc/deploy" sent={false} />
		</div>
	),
	sent: () => <DocsFeedbackBlock path="/docs/sdxc/deploy" sent />,
} satisfies Stories;
