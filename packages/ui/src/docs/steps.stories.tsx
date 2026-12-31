/**
 * A task in three numbered steps, the last with the command that finishes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { CodeBlock } from "../components/code-block.js";
import { HeadingScope } from "../components/heading-scope.js";

import { Steps } from "./steps.js";

export default {
	threeSteps: () => (
		<div mix={[is("full"), maxIs("42rem")]}>
			<HeadingScope level={2}>
				<Steps>
					<Steps.Item>
						<Steps.Title id="add-a-monitor">Add a monitor</Steps.Title>
						<p>Paste the URL you want watched and pick how often it is checked.</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title id="choose-who-gets-alerted">Choose who gets alerted</Steps.Title>
						<p>Route alerts to a person, a rotation or a Slack channel.</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title id="send-a-test-alert">Send a test alert</Steps.Title>
						<p>The alert arrives marked as a test, so nobody opens an incident for it.</p>
						<CodeBlock
							language="sh"
							code="curl -X POST https://api.acme.com/monitors/checkout/test"
							labels={{ copy: "Copy code", copied: "Copied" }}
						/>
					</Steps.Item>
				</Steps>
			</HeadingScope>
		</div>
	),
} satisfies Stories;
