/**
 * Live preview for `StepList`: three numbered steps the way a landing explains how to get
 * started, then a timeline that walks one incident from the first failed probe to the
 * all-clear, with a timestamp per step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { HeadingScope } from "@sdxc/ui";
import { StepList } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<StepList>
	<StepList.Item>
		<StepList.Title>Add a monitor</StepList.Title>
		<StepList.Body>Paste the URL you want watched.</StepList.Body>
	</StepList.Item>
	<StepList.Item>
		<StepList.Title>Pick who gets paged</StepList.Title>
		<StepList.Body>Route alerts to a person or a rotation.</StepList.Body>
	</StepList.Item>
	<StepList.Item>
		<StepList.Title>Share the status page</StepList.Title>
		<StepList.Body>Customers subscribe to updates.</StepList.Body>
	</StepList.Item>
</StepList>

<StepList variant="timeline">
	<StepList.Item>
		<StepList.Meta>14:02 UTC</StepList.Meta>
		<StepList.Title>Checkout starts failing</StepList.Title>
		<StepList.Body>
			Probes in eu-west and us-east both see <strong>503s from checkout</strong>, so the
			failure is confirmed in 3 seconds.
		</StepList.Body>
	</StepList.Item>
	<StepList.Item>
		<StepList.Meta>14:04 UTC</StepList.Meta>
		<StepList.Title>On-call acknowledges</StepList.Title>
		<StepList.Body>Ana gets the page with the failing region, the response body and the last deploy.</StepList.Body>
	</StepList.Item>
	<StepList.Item>
		<StepList.Meta>14:19 UTC</StepList.Meta>
		<StepList.Title>Back to green</StepList.Title>
		<StepList.Body>The rollback lands, every region passes, and subscribers get the all-clear.</StepList.Body>
	</StepList.Item>
</StepList>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), vstack({ gap: 16, align: "stretch" })]}>
			<HeadingScope>
				<StepList>
					<StepList.Item>
						<StepList.Title>Add a monitor</StepList.Title>
						<StepList.Body>Paste the URL you want watched.</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Pick who gets paged</StepList.Title>
						<StepList.Body>Route alerts to a person or a rotation.</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Title>Share the status page</StepList.Title>
						<StepList.Body>Customers subscribe to updates.</StepList.Body>
					</StepList.Item>
				</StepList>
			</HeadingScope>
			<HeadingScope>
				<StepList variant="timeline">
					<StepList.Item>
						<StepList.Meta>14:02 UTC</StepList.Meta>
						<StepList.Title>Checkout starts failing</StepList.Title>
						<StepList.Body>
							Probes in eu-west and us-east both see <strong>503s from checkout</strong>, so the
							failure is confirmed in 3 seconds.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:04 UTC</StepList.Meta>
						<StepList.Title>On-call acknowledges</StepList.Title>
						<StepList.Body>
							Ana gets the page with the failing region, the response body and the last deploy.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:19 UTC</StepList.Meta>
						<StepList.Title>Back to green</StepList.Title>
						<StepList.Body>
							The rollback lands, every region passes, and subscribers get the all-clear.
						</StepList.Body>
					</StepList.Item>
				</StepList>
			</HeadingScope>
		</div>
	),
};
