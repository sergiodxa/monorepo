/**
 * Live preview for `Steps`: the three steps of a monitoring quickstart, each title a
 * heading with an anchor a table of contents can link, one step carrying a command.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { HeadingScope } from "@sdxc/ui";
import { Steps } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<Steps>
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
		<pre><code>curl -X POST https://api.example.com/monitors/checkout/test</code></pre>
	</Steps.Item>
</Steps>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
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
						<pre style={{ margin: "0", overflowX: "auto" }}>
							<code>curl -X POST https://api.example.com/monitors/checkout/test</code>
						</pre>
					</Steps.Item>
				</Steps>
			</HeadingScope>
		</div>
	),
};
